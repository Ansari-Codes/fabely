import { chatsDb } from '#/Database/chats.db.js'
import { messagesDb } from '#/Database/messages.db.js'
import { toolsDb } from '#/Database/tools.db.js'
import { chatService } from '#/Services/chat.serve.js'
import { memoryService } from '#/Services/memory.serve.js'
import { ServiceError, settingsService } from '#/Services/settings.serve.js'
import { toolsService, type ToolEmit } from '#/Services/tools.serve.js'
import { getModelCapabilities, supportsReasoningEffort } from '@/Utils/ai/models.js'
import type { Attachment, Message, MessagePart, SendMessageInput } from '@/Utils/general/types.js'

type ToolCallAccumulator = {
  id: string
  type: 'function'
  function: { name: string; arguments: string }
}

function summarizeBinaryData(file: Attachment): string {
  const base64 = file.content.includes(',') ? file.content.split(',')[1] || '' : file.content
  let hexHead = ''
  try {
    const buf = Buffer.from(base64, 'base64')
    hexHead = buf.subarray(0, 32).toString('hex').match(/.{1,2}/g)?.join(' ') || ''
  } catch {
    hexHead = ''
  }
  const includeBase64 = base64.length <= 200_000 ? `\nBase64: ${base64}` : '\n(Binary payload omitted due to size > 150 KB)'
  return `### Attached binary file: ${file.name} (${file.type || 'application/octet-stream'}, ${file.size} bytes)\nFirst bytes (hex): ${hexHead || 'n/a'}${includeBase64}`
}

function buildApiMessageContent(
  message: Message,
  allowImages: boolean,
  references: string[] = [],
): string | Array<Record<string, unknown>> {
  const attachments = message.attachments || []
  let text = message.content

  const textAttachments = attachments.filter((a) => a.kind === 'text')
  if (textAttachments.length) {
    text +=
      '\n\n' +
      textAttachments.map((file) => `### Attached file: ${file.name}\n${file.content}`).join('\n\n')
  }

  const binaryAttachments = attachments.filter((a) => a.kind === 'binary')
  if (binaryAttachments.length) {
    text += '\n\n' + binaryAttachments.map((file) => summarizeBinaryData(file)).join('\n\n')
  }

  if (references.length) {
    text += `\n\nAttached chat reference ID(s): ${references.join(', ')}. Use the read_chat tool to retrieve them only if relevant.`
  }

  const imageAttachments = attachments.filter((a) => a.kind === 'image')
  if (!imageAttachments.length) {
    return text
  }

  if (!allowImages) {
    return `${text}\n\n[User attached ${imageAttachments.length} image(s): ${imageAttachments.map((i) => i.name).join(', ')}, omitted because the current model does not support image input.]`
  }

  const parts: Array<Record<string, unknown>> = [{ type: 'text', text }]
  for (const img of imageAttachments) {
    parts.push({
      type: 'image_url',
      image_url: { url: img.content },
    })
  }
  return parts
}

export const aiService = {
  async listModels(): Promise<string[]> {
    const settings = settingsService.get()
    const key = settingsService.getActiveApiKey(settings)
    if (!key) return []

    const response = await fetch(`${settings.apiBaseUrl}/models`, {
      headers: { Authorization: `Bearer ${key}` },
      signal: AbortSignal.timeout(15_000),
    })

    if (!response.ok) {
      throw new ServiceError(response.status, `Model provider returned ${response.status}`)
    }

    const body = (await response.json()) as {
      data?: Array<string | { id?: string }>
      models?: Array<string | { id?: string }>
    }

    return (body.data || body.models || [])
      .map((model) => (typeof model === 'string' ? model : model.id || ''))
      .filter(Boolean)
  },

  async streamChat(chatId: string, input: SendMessageInput, emit: ToolEmit, signal?: AbortSignal): Promise<void> {
    const chat = chatsDb.getById(chatId)
    if (!chat) throw new ServiceError(404, 'Chat not found')

    const incomingAttachments = Array.isArray(input.attachments) ? input.attachments : []
    const content = String(input.content || '').trim() || (incomingAttachments.length ? 'Please review the attached media/file.' : '')
    if (!content) throw new ServiceError(400, 'Message cannot be empty')

    const settings = settingsService.get()
    const key = settingsService.getActiveApiKey(settings)
    if (!key) throw new ServiceError(400, 'Add an API key in Settings before sending a message')
    if (!settings.defaultModel) throw new ServiceError(400, 'Choose a default model in Settings before sending a message')

    const capabilities = getModelCapabilities(settings.defaultModel)
    if (incomingAttachments.some((a) => a.kind === 'image') && !capabilities.images) {
      throw new ServiceError(400, `Model "${settings.defaultModel}" does not support image attachments.`)
    }

    const savedUser = chatService.saveUserMessage(chat, content, incomingAttachments)
    const dbMessages = messagesDb.listByChat(chat.id)
    const references = Array.isArray(input.references) ? input.references : []

    const historyMessages: Array<Record<string, unknown>> = dbMessages.map((msg) => {
      if (msg.role === 'user') {
        const msgRefs = msg.id === savedUser.id ? references : []
        return {
          role: 'user',
          content: buildApiMessageContent(msg, capabilities.images, msgRefs),
        }
      }
      return { role: msg.role, content: msg.content }
    })

    let systemPrompt = settings.systemPrompt.trim()
    if (settings.memoryEnabled) {
      const memories = memoryService.list().slice(0, 12)
      if (memories.length > 0) {
        const memoryLines = memories.map((m) => `- ${m.content}`).join('\n')
        systemPrompt = `${systemPrompt}\n\nSaved workspace memories:\n${memoryLines}`.trim()
      }
    }
    if (systemPrompt) {
      historyMessages.unshift({ role: 'system', content: systemPrompt })
    }

    const enabledTools = toolsDb.list().filter((tool) => tool.enabled)
    const openAITools = toolsService.buildOpenAITools(enabledTools, settings.memoryEnabled)

    let answer = ''
    const parts: MessagePart[] = []
    const maxTurns = 8

    const appendTextDelta = (deltaText: string) => {
      answer += deltaText
      const last = parts[parts.length - 1]
      if (last && last.type === 'text') {
        last.text += deltaText
      } else {
        parts.push({ type: 'text', text: deltaText })
      }
      emit({ delta: deltaText })
    }

    const trackedEmit: ToolEmit = (event) => {
      if (event.toolEvent) {
        const existingIndex = parts.findIndex(
          (part) => part.type === 'tool' && part.tool.id === event.toolEvent!.id,
        )
        if (existingIndex >= 0) {
          parts[existingIndex] = { type: 'tool', tool: event.toolEvent }
        } else {
          parts.push({ type: 'tool', tool: event.toolEvent })
        }
      }
      emit(event)
    }

    for (let turn = 0; turn < maxTurns; turn++) {
      const payload: Record<string, unknown> = {
        model: settings.defaultModel,
        messages: historyMessages,
        stream: true,
      }

      if (supportsReasoningEffort(settings.defaultModel) && input.thinking) {
        const effort = input.thinkingEffort && input.thinkingEffort !== 'off' ? input.thinkingEffort : 'medium'
        payload.reasoning_effort = effort
      }

      if (openAITools.length > 0) {
        payload.tools = openAITools
        payload.tool_choice = 'auto'
      }

      const response = await fetch(`${settings.apiBaseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${key}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload),
        signal,
      })

      if (!response.ok || !response.body) {
        const detail = await response.text()
        throw new Error(`AI provider returned ${response.status}: ${detail.slice(0, 600)}`)
      }

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let buffer = ''
      const calls: ToolCallAccumulator[] = []

      while (true) {
        const { value, done } = await reader.read()
        if (done) break
        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        buffer = lines.pop() || ''

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const data = line.slice(6).trim()
          if (data === '[DONE]') continue
          let chunk: {
            choices?: Array<{
              delta?: {
                content?: string
                tool_calls?: Array<{
                  index: number
                  id?: string
                  function?: { name?: string; arguments?: string }
                }>
              }
            }>
          }
          try {
            chunk = JSON.parse(data)
          } catch {
            continue
          }

          const delta = chunk.choices?.[0]?.delta
          if (!delta) continue

          if (delta.content) {
            appendTextDelta(delta.content)
          }

          for (const call of delta.tool_calls || []) {
            const current = calls[call.index] || {
              id: '',
              type: 'function',
              function: { name: '', arguments: '' },
            }
            if (call.id) current.id = call.id
            if (call.function?.name) current.function.name += call.function.name
            if (call.function?.arguments) current.function.arguments += call.function.arguments
            calls[call.index] = current
          }
        }
      }

      const validCalls = calls.filter(Boolean)
      if (!validCalls.length || turn === maxTurns - 1) break

      historyMessages.push({ role: 'assistant', content: null, tool_calls: validCalls })
      for (const call of validCalls) {
        const toolResult = await toolsService.executeCall(call.function.name, call.function.arguments, {
          enabledTools,
          autoApprove: settings.autoApprove,
          memoryEnabled: settings.memoryEnabled,
          emit: trackedEmit,
        })
        historyMessages.push({
          role: 'tool',
          tool_call_id: call.id,
          content: toolResult,
        })
      }
    }

    const { message, chat: updatedChat } = chatService.saveAssistantMessage(chat.id, answer, parts)
    emit({ done: true, message, chat: updatedChat })
  },
}
