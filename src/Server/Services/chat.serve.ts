import { randomUUID } from 'node:crypto'
import { chatsDb } from '#/Database/chats.db.js'
import { messagesDb } from '#/Database/messages.db.js'
import { ServiceError } from '#/Services/settings.serve.js'
import { MAX_MEDIA_ATTACHMENT_BYTES } from '@/Utils/files/attachments.js'
import type { Attachment, Chat, Message, MessagePart } from '@/Utils/general/types.js'

const nowIso = () => new Date().toISOString()

export const chatService = {
  list(query = ''): Chat[] {
    return chatsDb.list(query)
  },

  create(rawTitle?: string): Chat {
    const timestamp = nowIso()
    const title = String(rawTitle || 'New conversation').trim().slice(0, 120) || 'New conversation'
    return chatsDb.create({
      id: randomUUID(),
      title,
      created_at: timestamp,
      updated_at: timestamp,
    })
  },

  getWithMessages(id: string): Chat & { messages: Message[] } {
    const chat = chatsDb.getById(id)
    if (!chat) throw new ServiceError(404, 'Chat not found')
    return { ...chat, messages: messagesDb.listByChat(chat.id) }
  },

  rename(id: string, rawTitle: string): Chat {
    const chat = chatsDb.getById(id)
    if (!chat) throw new ServiceError(404, 'Chat not found')
    const title = String(rawTitle || '').trim().slice(0, 120)
    if (!title) throw new ServiceError(400, 'A chat title is required')
    return chatsDb.updateTitle(chat.id, title, nowIso())!
  },

  remove(id: string): void {
    if (!chatsDb.delete(id)) {
      throw new ServiceError(404, 'Chat not found')
    }
  },

  deleteMessagesFrom(chatId: string, messageId: string): void {
    const deleted = messagesDb.deleteFromMessageOnwards(chatId, messageId)
    if (!deleted) throw new ServiceError(404, 'Message not found')
    chatsDb.touch(chatId, nowIso())
  },

  saveUserMessage(chat: Chat, content: string, attachments: Attachment[] = []): Message {
    const timestamp = nowIso()
    const savedAttachments: Attachment[] = []

    const messageId = randomUUID()
    for (const file of attachments) {
      if (
        typeof file?.name !== 'string' ||
        typeof file?.content !== 'string' ||
        Buffer.byteLength(file.content, 'utf8') > MAX_MEDIA_ATTACHMENT_BYTES * 1.4
      ) {
        continue
      }
      const id = randomUUID()
      messagesDb.insertAttachment(id, chat.id, messageId, file, timestamp)
      savedAttachments.push({ ...file, id })
    }

    const message: Message = {
      id: messageId,
      chat_id: chat.id,
      role: 'user',
      content,
      ...(savedAttachments.length ? { attachments: savedAttachments } : {}),
      created_at: timestamp,
    }
    messagesDb.insert(message)

    if (chat.title === 'New conversation') {
      const derivedTitle = content.split(/\s+/).slice(0, 7).join(' ').slice(0, 60) || 'New conversation'
      chatsDb.updateTitle(chat.id, derivedTitle, timestamp)
    } else {
      chatsDb.touch(chat.id, timestamp)
    }

    return message
  },

  saveAssistantMessage(
    chatId: string,
    content: string,
    parts?: MessagePart[],
  ): { message: Message; chat: Chat } {
    const timestamp = nowIso()
    const message: Message = {
      id: randomUUID(),
      chat_id: chatId,
      role: 'assistant',
      content,
      ...(parts?.length ? { parts } : {}),
      created_at: timestamp,
    }
    messagesDb.insert(message)
    chatsDb.touch(chatId, timestamp)
    const chat = chatsDb.getById(chatId)
    if (!chat) throw new ServiceError(404, 'Chat not found')
    return { message, chat }
  },

  readChatForTool(chatId: string): { title: string; messages: Array<{ role: string; content: string }> } | null {
    const referenced = chatsDb.getById(chatId)
    if (!referenced) return null
    return {
      title: referenced.title,
      messages: messagesDb.listByChat(referenced.id).map(({ role, content }) => ({ role, content })),
    }
  },
}
