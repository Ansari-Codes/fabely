<script setup lang="ts">
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from 'vue'
import AppChat from '@/App/Chat/CompChat.vue'
import AppSettings from '@/App/Settings/CompSettings.vue'
import AppSidebar from '@/App/Sidebar/CompSidebar.vue'
import { getModels } from '@/Funs/ai/get-models.fun'
import { streamResponse } from '@/Funs/ai/stream-response.fun'
import { createChat, deleteChat, readChat, renameChat } from '@/Funs/chat/read-chat.fun'
import { searchChats } from '@/Funs/chat/search-chats.fun'
import { deleteMessageFrom } from '@/Funs/chat/send-message.fun'
import { getSettings, saveSettings } from '@/Funs/settings/save-settings.fun'
import { approveTool } from '@/Funs/tools/add-tool.fun'
import { getTools } from '@/Funs/tools/get-tools.fun'
import UToast from '@/UI/UToast.vue'
import {
  DEFAULT_SETTINGS,
  type AppTool,
  type ApprovalRequest,
  type Attachment,
  type Chat,
  type Message,
  type MessagePart,
  type Settings,
} from '@/Utils/general/types'

const chats = ref<Chat[]>([])
const currentChat = ref<Chat | null>(null)
const messages = ref<Message[]>([])
const settings = ref<Settings>({ ...DEFAULT_SETTINGS })
const tools = ref<AppTool[]>([])
const models = ref<string[]>([])
const draft = ref('')
const search = ref('')
const busy = ref(false)
const sidebarOpen = ref(true)
const settingsOpen = ref(false)
const settingsTab = ref('provider')
const errorMessage = ref('')
const attachments = ref<Attachment[]>([])
const chatReference = ref('')
const thinkingEnabled = ref(true)
const pendingApproval = ref<ApprovalRequest | null>(null)

const streamController = ref<AbortController | null>(null)
const sidebarRef = ref<InstanceType<typeof AppSidebar> | null>(null)
const chatRef = ref<InstanceType<typeof AppChat> | null>(null)

const activeToolsCount = computed(() => tools.value.filter((tool) => tool.enabled).length)

function showError(error: unknown) {
  errorMessage.value = error instanceof Error ? error.message : String(error || 'Something went wrong')
  window.setTimeout(() => {
    errorMessage.value = ''
  }, 6000)
}

async function refreshChats() {
  chats.value = await searchChats(search.value)
}

async function selectChat(chat: Chat) {
  currentChat.value = chat
  pendingApproval.value = null
  const result = await readChat(chat.id)
  currentChat.value = result
  messages.value = result.messages
  await chatRef.value?.scrollToLatest()
}

async function handleNewChat() {
  try {
    const chat = await createChat()
    chats.value.unshift(chat)
    currentChat.value = chat
    messages.value = []
    pendingApproval.value = null
    draft.value = ''
    attachments.value = []
    if (window.innerWidth < 760) sidebarOpen.value = false
    await nextTick()
    chatRef.value?.focusComposer()
  } catch (error) {
    showError(error)
  }
}

async function handleRenameChat(chat: Chat, title: string) {
  try {
    const updated = await renameChat(chat.id, title)
    chats.value = chats.value.map((item) => (item.id === chat.id ? updated : item))
    if (currentChat.value?.id === chat.id) currentChat.value = updated
  } catch (error) {
    showError(error)
  }
}

async function handleDeleteChat(chat: Chat) {
  try {
    await deleteChat(chat.id)
    chats.value = chats.value.filter((item) => item.id !== chat.id)
    if (currentChat.value?.id === chat.id) {
      currentChat.value = null
      messages.value = []
      if (chats.value[0]) await selectChat(chats.value[0])
    }
  } catch (error) {
    showError(error)
  }
}

async function handleLoadModels() {
  try {
    models.value = await getModels()
  } catch (error) {
    showError(error)
  }
}

async function persistQuickSettings(partial: Partial<Settings>) {
  settings.value = { ...settings.value, ...partial }
  try {
    settings.value = await saveSettings(settings.value)
  } catch (error) {
    showError(error)
  }
}

async function handleRespondApproval(approved: boolean) {
  const approval = pendingApproval.value
  if (!approval) return
  pendingApproval.value = null
  try {
    await approveTool(approval.id, approved)
  } catch (error) {
    showError(error)
  }
}

function ensureStreamingAssistant(chatId: string, existing: Message | null): Message {
  if (existing) return existing
  const created: Message = {
    id: `stream-${Date.now()}`,
    chat_id: chatId,
    role: 'assistant',
    content: '',
    parts: [],
    created_at: new Date().toISOString(),
  }
  messages.value.push(created)
  return messages.value[messages.value.length - 1]
}

async function handleSend() {
  if (busy.value) {
    streamController.value?.abort()
    busy.value = false
    return
  }
  const content = draft.value.trim()
  if (!content && !attachments.value.length) return
  if (!currentChat.value) await handleNewChat()
  if (!currentChat.value) return

  const chatId = currentChat.value.id
  const sentAttachments = [...attachments.value]
  const reference = chatReference.value.trim()
  const displayContent = content || 'Please review the attached media/file.'

  draft.value = ''
  attachments.value = []
  chatReference.value = ''
  pendingApproval.value = null

  messages.value.push({
    id: `local-${Date.now()}`,
    chat_id: chatId,
    role: 'user',
    content: displayContent,
    ...(sentAttachments.length ? { attachments: sentAttachments } : {}),
    created_at: new Date().toISOString(),
  })

  busy.value = true
  const controller = new AbortController()
  streamController.value = controller
  await chatRef.value?.scrollToLatest()

  try {
    let assistant: Message | null = null
    await streamResponse(
      chatId,
      {
        content: displayContent,
        references: reference ? [reference] : [],
        attachments: sentAttachments,
        thinking: thinkingEnabled.value,
      },
      controller.signal,
      async (event) => {
        if (event.toolEvent) {
          assistant = ensureStreamingAssistant(chatId, assistant)
          const parts: MessagePart[] = assistant.parts ?? (assistant.parts = [])
          const idx = parts.findIndex((p) => p.type === 'tool' && p.tool.id === event.toolEvent!.id)
          if (idx >= 0) {
            parts[idx] = { type: 'tool', tool: event.toolEvent }
          } else {
            parts.push({ type: 'tool', tool: event.toolEvent })
          }
          await chatRef.value?.scrollToLatest()
        }
        if (event.approvalRequired) {
          pendingApproval.value = event.approvalRequired
          await chatRef.value?.scrollToLatest()
        }
        if (event.delta) {
          assistant = ensureStreamingAssistant(chatId, assistant)
          assistant.content += event.delta
          const parts: MessagePart[] = assistant.parts ?? (assistant.parts = [])
          const lastPart = parts[parts.length - 1]
          if (lastPart && lastPart.type === 'text') {
            lastPart.text += event.delta
          } else {
            parts.push({ type: 'text', text: event.delta })
          }
          await chatRef.value?.scrollToLatest()
        }
        if (event.done) {
          if (assistant && event.message) Object.assign(assistant, event.message)
          if (event.chat) currentChat.value = event.chat
        }
      },
    )
    await refreshChats()
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return
    showError(error)
    messages.value = messages.value.filter((message) => !message.id.startsWith('stream-'))
  } finally {
    busy.value = false
    pendingApproval.value = null
    streamController.value = null
    await chatRef.value?.scrollToLatest()
  }
}

async function handleRegenerate() {
  const lastUser = [...messages.value].reverse().find((message) => message.role === 'user')
  if (!lastUser || !currentChat.value) return
  try {
    await deleteMessageFrom(currentChat.value.id, lastUser.id)
  } catch (error) {
    showError(error)
    return
  }
  const index = messages.value.findIndex((message) => message.id === lastUser.id)
  if (index >= 0) messages.value.splice(index)
  draft.value = lastUser.content
  attachments.value = lastUser.attachments ? [...lastUser.attachments] : []
  await handleSend()
}

async function copyMessage(message: Message) {
  try {
    await navigator.clipboard.writeText(message.content)
  } catch (error) {
    showError(error)
  }
}

async function copyChatId() {
  if (!currentChat.value) return
  try {
    await navigator.clipboard.writeText(currentChat.value.id)
  } catch (error) {
    showError(error)
  }
}

function openSettings(tab = 'provider') {
  settingsTab.value = tab
  settingsOpen.value = true
}

function onGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault()
    void handleNewChat()
  } else if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'f') {
    event.preventDefault()
    sidebarOpen.value = true
    void nextTick(() => sidebarRef.value?.focusSearch())
  }
}

watch(search, () => {
  void refreshChats().catch(showError)
})
watch(
  () => settings.value.appearance,
  (value) => {
    document.documentElement.dataset.theme = value
  },
)
watch(
  () => settings.value.accent,
  (value) => {
    document.documentElement.style.setProperty('--accent', value)
  },
)

onMounted(async () => {
  window.addEventListener('keydown', onGlobalKeydown)
  try {
    const [loadedSettings, loadedTools] = await Promise.all([getSettings(), getTools()])
    settings.value = loadedSettings
    tools.value = loadedTools
    document.documentElement.dataset.theme = loadedSettings.appearance
    document.documentElement.style.setProperty('--accent', loadedSettings.accent)
    await refreshChats()
    if (chats.value[0]) await selectChat(chats.value[0])
  } catch (error) {
    showError(error)
  }
})

onUnmounted(() => {
  window.removeEventListener('keydown', onGlobalKeydown)
})
</script>

<template>
  <div class="flex h-screen min-h-[540px] w-full overflow-hidden bg-[var(--canvas)]">
    <AppSidebar
      ref="sidebarRef"
      :open="sidebarOpen"
      :chats="chats"
      :current-chat-id="currentChat?.id"
      :search="search"
      :active-tools-count="activeToolsCount"
      :memory-enabled="settings.memoryEnabled"
      @close="sidebarOpen = false"
      @new-chat="handleNewChat"
      @select-chat="selectChat"
      @rename-chat="handleRenameChat"
      @delete-chat="handleDeleteChat"
      @update:search="search = $event"
      @open-settings="openSettings"
    />

    <AppChat
      ref="chatRef"
      :sidebar-open="sidebarOpen"
      :current-chat="currentChat"
      :chats="chats"
      :messages="messages"
      :draft="draft"
      :selected-model="settings.defaultModel"
      :models="models"
      :thinking-enabled="thinkingEnabled"
      :auto-approve="settings.autoApprove"
      :attachments="attachments"
      :chat-reference="chatReference"
      :busy="busy"
      :pending-approval="pendingApproval"
      @open-sidebar="sidebarOpen = true"
      @open-settings="openSettings('provider')"
      @copy-chat-id="copyChatId"
      @copy-message="copyMessage"
      @regenerate="handleRegenerate"
      @respond-approval="handleRespondApproval"
      @update:draft="draft = $event"
      @update:selected-model="persistQuickSettings({ defaultModel: $event })"
      @update:thinking-enabled="thinkingEnabled = $event"
      @update:auto-approve="persistQuickSettings({ autoApprove: $event })"
      @update:chat-reference="chatReference = $event"
      @add-attachments="attachments.push(...$event)"
      @remove-attachment="attachments.splice($event, 1)"
      @load-models="handleLoadModels"
      @send="handleSend"
      @error="showError"
    />

    <UToast :message="errorMessage" @dismiss="errorMessage = ''" />

    <AppSettings
      :open="settingsOpen"
      :initial-tab="settingsTab"
      :settings="settings"
      :tools="tools"
      :models="models"
      @close="settingsOpen = false"
      @update:settings="settings = $event"
      @update:tools="tools = $event"
      @refresh-models="handleLoadModels"
      @error="showError"
    />
  </div>
</template>
