<script setup lang="ts">
import { computed, ref } from 'vue'
import AppComposer from '@/App/Chat/CompComposer.vue'
import CompChatHistory from '@/Comps/Chat/CompChatHistory.vue'
import UBadge from '@/UI/UBadge.vue'
import UButton from '@/UI/UButton.vue'
import UIconButton from '@/UI/UIconButton.vue'
import UModal from '@/UI/UModal.vue'
import { formatFileSize } from '@/Utils/files/attachments'
import type { ApprovalRequest, Attachment, Chat, Message } from '@/Utils/general/types'

defineProps<{
  sidebarOpen: boolean
  currentChat: Chat | null
  chats: Chat[]
  messages: Message[]
  draft: string
  selectedModel: string
  models: string[]
  thinkingEnabled: boolean
  autoApprove: boolean
  attachments: Attachment[]
  chatReference: string
  busy: boolean
  pendingApproval: ApprovalRequest | null
}>()

const emit = defineEmits<{
  openSidebar: []
  openSettings: []
  copyChatId: []
  copyMessage: [message: Message]
  regenerate: []
  respondApproval: [approved: boolean]
  'update:draft': [value: string]
  'update:selectedModel': [value: string]
  'update:thinkingEnabled': [value: boolean]
  'update:autoApprove': [value: boolean]
  'update:chatReference': [value: string]
  addAttachments: [files: Attachment[]]
  removeAttachment: [index: number]
  loadModels: []
  send: []
  error: [error: unknown]
}>()

const historyRef = ref<InstanceType<typeof CompChatHistory> | null>(null)
const composerRef = ref<InstanceType<typeof AppComposer> | null>(null)
const isDragging = ref(false)
const previewItem = ref<Attachment | null>(null)

const binaryHexPreview = computed(() => {
  if (!previewItem.value || previewItem.value.kind !== 'binary') return ''
  const raw = previewItem.value.content
  const b64 = raw.includes(',') ? raw.split(',')[1] || '' : raw
  try {
    const bytes = Uint8Array.from(atob(b64.slice(0, 512)), (c) => c.charCodeAt(0))
    return Array.from(bytes.slice(0, 128))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join(' ')
  } catch {
    return 'Binary data'
  }
})

function pickSuggestion(text: string) {
  emit('update:draft', text)
  composerRef.value?.focusInput()
}

function onDragOver(event: DragEvent) {
  if (event.dataTransfer?.types.includes('Files')) {
    event.preventDefault()
    isDragging.value = true
  }
}

function onDragLeave(event: DragEvent) {
  if (event.currentTarget === event.target) {
    isDragging.value = false
  }
}

async function onDrop(event: DragEvent) {
  event.preventDefault()
  isDragging.value = false
  const files = Array.from(event.dataTransfer?.files || [])
  if (files.length) {
    await composerRef.value?.addFiles(files)
  }
}

function downloadPreview() {
  if (!previewItem.value) return
  const link = document.createElement('a')
  if (previewItem.value.kind === 'text') {
    const blob = new Blob([previewItem.value.content], { type: previewItem.value.type || 'text/plain' })
    link.href = URL.createObjectURL(blob)
  } else {
    link.href = previewItem.value.content
  }
  link.download = previewItem.value.name || 'attachment'
  link.click()
}

function scrollToLatest() {
  return historyRef.value?.scrollToLatest()
}

function focusComposer() {
  composerRef.value?.focusInput()
}

defineExpose({ scrollToLatest, focusComposer })
</script>

<template>
  <main
    class="relative flex min-w-0 flex-1 flex-col bg-[var(--surface)]"
    @dragover="onDragOver"
    @dragleave="onDragLeave"
    @drop="onDrop"
  >
    <div
      v-if="isDragging"
      class="pointer-events-none absolute inset-3 z-20 grid place-items-center rounded-xl border-2 border-dashed border-[var(--accent)] bg-[color-mix(in_srgb,var(--accent-soft)_85%,transparent)]"
    >
      <div class="rounded-lg border border-[var(--accent)] bg-[var(--surface)] px-5 py-3 text-center shadow-sm">
        <div class="text-[13px] font-semibold text-[var(--ink)]">Drop files to attach</div>
        <div class="mt-0.5 text-[11px] text-[var(--muted)]">Supports PNG/images, text/code, and binary files</div>
      </div>
    </div>

    <header
      class="z-[1] flex h-[56px] shrink-0 items-center justify-between border-b border-[var(--line)] bg-[var(--surface)] px-7 max-md:px-4"
    >
      <div class="flex min-w-0 items-center gap-2">
        <UIconButton
          v-if="!sidebarOpen"
          aria-label="Open sidebar"
          class="-ml-2"
          @click="emit('openSidebar')"
        >
          ☰
        </UIconButton>
        <span class="whitespace-nowrap text-[12px] text-[var(--muted)] max-md:hidden">
          Workspace <span class="px-1 opacity-50">/</span>
        </span>
        <span class="max-w-[360px] max-md:max-w-[46vw] truncate text-[12.5px] font-semibold text-[var(--ink)]">
          {{ currentChat?.title || 'New conversation' }}
        </span>
        <button
          v-if="currentChat"
          type="button"
          title="Copy chat ID"
          class="max-md:hidden shrink-0 cursor-pointer rounded border border-[var(--line)] bg-[var(--canvas)] px-1.5 py-0.5 font-[family-name:var(--mono)] text-[10px] text-[var(--muted)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
          @click="emit('copyChatId')"
        >
          #{{ currentChat.id.slice(0, 8) }}
        </button>
      </div>

      <div class="flex items-center gap-3">
        <span
          class="flex items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--canvas)] px-2.5 py-1 text-[11px] text-[var(--muted)] max-md:px-2 max-md:text-[0px]"
        >
          <span class="inline-block h-2 w-2 shrink-0 rounded-full bg-[#3f9465]" />
          Local workspace
        </span>
        <UIconButton aria-label="Settings" class="text-[16px]" @click="emit('openSettings')">
          ⚙
        </UIconButton>
      </div>
    </header>

    <section
      v-if="!messages.length"
      class="flex flex-1 flex-col items-center justify-center overflow-y-auto px-5 pt-8 pb-3 text-center max-md:px-4 max-md:py-6"
    >
      <div class="mb-4 flex items-center gap-2 text-[10.5px] font-bold tracking-[0.14em] text-[var(--muted)]">
        <span class="text-[14px] text-[var(--accent)]">✳</span>
        YOUR THOUGHT PARTNER
      </div>

      <h1
        class="m-0 font-[family-name:var(--display)] text-[clamp(30px,3.8vw,44px)] font-semibold leading-[1.2] tracking-[-1.6px] text-[var(--ink)]"
      >
        A little more <span class="text-[var(--accent)]">clarity.</span><br />
        A lot more <span class="text-[var(--accent)]">possibility.</span>
      </h1>

      <p class="mt-3.5 mb-7 text-[13px] leading-relaxed text-[var(--muted)]">
        A crisp local workspace to think, inspect media, create files, and search the web.<br />
        What would you like to work on?
      </p>

      <div class="grid w-[min(100%,660px)] max-md:max-w-[420px] grid-cols-3 max-md:grid-cols-1 gap-3 max-md:gap-2">
        <button
          type="button"
          class="relative flex min-h-[110px] max-md:min-h-[74px] cursor-pointer flex-col items-start rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-4 max-md:py-3 max-md:pr-3 max-md:pl-12 text-left text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent-soft)_35%,var(--surface))]"
          @click="pickSuggestion('Help me make sense of an idea I have')"
        >
          <span
            class="mb-3 max-md:absolute max-md:top-3.5 max-md:left-3 max-md:mb-0 grid h-6 w-6 place-items-center rounded-md bg-[#f0ebff] text-[13px] text-[#7c53d6]"
          >
            ✳
          </span>
          <strong class="mb-1 text-[12px] font-semibold">Explore an idea</strong>
          <span class="text-[11px] text-[var(--muted)]">Start with a thought, see where it goes</span>
          <span class="absolute top-3.5 right-3 text-[13px] text-[var(--muted)]">↗</span>
        </button>

        <button
          type="button"
          class="relative flex min-h-[110px] max-md:min-h-[74px] cursor-pointer flex-col items-start rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-4 max-md:py-3 max-md:pr-3 max-md:pl-12 text-left text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent-soft)_35%,var(--surface))]"
          @click="pickSuggestion('Create an HTML page and open it in the browser about ')"
        >
          <span
            class="mb-3 max-md:absolute max-md:top-3.5 max-md:left-3 max-md:mb-0 grid h-6 w-6 place-items-center rounded-md bg-[#e7f4ec] text-[13px] text-[#3a8d5e]"
          >
            ↗
          </span>
          <strong class="mb-1 text-[12px] font-semibold">Build &amp; preview</strong>
          <span class="text-[11px] text-[var(--muted)]">Create files or launch a page in browser</span>
          <span class="absolute top-3.5 right-3 text-[13px] text-[var(--muted)]">↗</span>
        </button>

        <button
          type="button"
          class="relative flex min-h-[110px] max-md:min-h-[74px] cursor-pointer flex-col items-start rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-4 max-md:py-3 max-md:pr-3 max-md:pl-12 text-left text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[color-mix(in_srgb,var(--accent-soft)_35%,var(--surface))]"
          @click="pickSuggestion('Search the web and summarize the latest on ')"
        >
          <span
            class="mb-3 max-md:absolute max-md:top-3.5 max-md:left-3 max-md:mb-0 grid h-6 w-6 place-items-center rounded-md bg-[#fdf1e4] text-[13px] text-[#c27b35]"
          >
            ⌘
          </span>
          <strong class="mb-1 text-[12px] font-semibold">Research &amp; solve</strong>
          <span class="text-[11px] text-[var(--muted)]">Search the web or inspect local files</span>
          <span class="absolute top-3.5 right-3 text-[13px] text-[var(--muted)]">↗</span>
        </button>
      </div>

      <div class="mt-6 flex items-center gap-1.5 text-[11px] text-[var(--muted)]">
        <span class="text-[var(--accent)]">✦</span>
        <span>Your conversations, files, and media stay on this device.</span>
      </div>
    </section>

    <CompChatHistory
      v-else
      ref="historyRef"
      :messages="messages"
      :chat-created-at="currentChat?.created_at"
      :busy="busy"
      :pending-approval="pendingApproval"
      @copy-message="emit('copyMessage', $event)"
      @regenerate="emit('regenerate')"
      @copy-error="emit('error', $event)"
      @respond-approval="emit('respondApproval', $event)"
      @preview-attachment="previewItem = $event"
    />

    <AppComposer
      ref="composerRef"
      :draft="draft"
      :selected-model="selectedModel"
      :models="models"
      :chats="chats"
      :current-chat-id="currentChat?.id"
      :thinking-enabled="thinkingEnabled"
      :auto-approve="autoApprove"
      :attachments="attachments"
      :chat-reference="chatReference"
      :busy="busy"
      @update:draft="emit('update:draft', $event)"
      @update:selected-model="emit('update:selectedModel', $event)"
      @update:thinking-enabled="emit('update:thinkingEnabled', $event)"
      @update:auto-approve="emit('update:autoApprove', $event)"
      @update:chat-reference="emit('update:chatReference', $event)"
      @add-attachments="emit('addAttachments', $event)"
      @remove-attachment="emit('removeAttachment', $event)"
      @load-models="emit('loadModels')"
      @send="emit('send')"
      @error="emit('error', $event)"
    />

    <UModal
      :open="Boolean(previewItem)"
      wide
      :title="previewItem?.name || 'Attachment preview'"
      @close="previewItem = null"
    >
      <div v-if="previewItem" class="thin-scroll flex flex-col gap-3 overflow-y-auto p-5">
        <div class="flex flex-wrap items-center gap-2 text-[11.5px] text-[var(--muted)]">
          <UBadge tone="accent">{{ previewItem.kind.toUpperCase() }}</UBadge>
          <span>{{ previewItem.type || 'application/octet-stream' }}</span>
          <span v-if="previewItem.size">· {{ formatFileSize(previewItem.size) }}</span>
        </div>

        <img
          v-if="previewItem.kind === 'image'"
          :src="previewItem.content"
          :alt="previewItem.name"
          class="mx-auto max-h-[65vh] max-w-full rounded-lg border border-[var(--line)] object-contain"
        />

        <pre
          v-else-if="previewItem.kind === 'text'"
          class="m-0 max-h-[60vh] overflow-auto rounded-lg border border-[var(--line)] bg-[var(--canvas)] p-3 font-[family-name:var(--mono)] text-[11.5px] leading-relaxed text-[var(--ink)] whitespace-pre-wrap"
        >{{ previewItem.content }}</pre>

        <div v-else class="flex flex-col gap-2">
          <p class="m-0 text-[12px] text-[var(--muted)]">Hex preview (first 128 bytes):</p>
          <pre
            class="m-0 max-h-48 overflow-auto rounded-lg border border-[var(--line)] bg-[#1d1b23] p-3 font-[family-name:var(--mono)] text-[11.5px] text-[#e2dfec] whitespace-pre-wrap"
          >{{ binaryHexPreview }}</pre>
        </div>
      </div>

      <template #footer>
        <div class="ml-auto flex gap-2">
          <UButton variant="secondary" @click="downloadPreview">Download</UButton>
          <UButton variant="primary" @click="previewItem = null">Close</UButton>
        </div>
      </template>
    </UModal>
  </main>
</template>
