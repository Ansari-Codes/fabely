<script setup lang="ts">
import { computed, ref } from 'vue'
import CompToolActivity from '@/Comps/Chat/CompToolActivity.vue'
import UBadge from '@/UI/UBadge.vue'
import { renderMarkdown } from '@/Utils/chat/markdown'
import { formatFileSize } from '@/Utils/files/attachments'
import { formatTime } from '@/Utils/general/format'
import type { ApprovalRequest, Attachment, Message, MessagePart } from '@/Utils/general/types'

const props = defineProps<{
  message: Message
  isLastAssistant: boolean
  pendingApproval: ApprovalRequest | null
}>()

const emit = defineEmits<{
  copyMessage: [message: Message]
  regenerate: []
  copyError: [error: unknown]
  respondApproval: [approved: boolean]
  previewAttachment: [attachment: Attachment]
}>()

const copied = ref(false)

const normalizedParts = computed<MessagePart[]>(() => {
  if (props.message.parts?.length) {
    return props.message.parts
  }
  return props.message.content ? [{ type: 'text', text: props.message.content }] : []
})

function onCopyClick() {
  emit('copyMessage', props.message)
  copied.value = true
  window.setTimeout(() => {
    copied.value = false
  }, 1400)
}

async function handleContentClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  const img = target.closest<HTMLImageElement>('img.md-image')
  if (img) {
    emit('previewAttachment', {
      name: img.alt || 'Image',
      type: 'image/*',
      size: 0,
      kind: 'image',
      content: img.src,
    })
    return
  }

  const button = target.closest<HTMLButtonElement>('.copy-code')
  if (!button) return
  const code = document.getElementById(button.dataset.code || '')?.textContent || ''
  try {
    await navigator.clipboard.writeText(code)
    button.textContent = 'Copied'
    window.setTimeout(() => {
      button.textContent = 'Copy code'
    }, 1200)
  } catch (error) {
    emit('copyError', error)
  }
}
</script>

<template>
  <article
    class="mx-auto mb-7 flex gap-3"
    :class="message.role === 'user' ? 'items-start justify-end' : 'items-start'"
  >
    <div
      v-if="message.role === 'assistant'"
      class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-control border border-border bg-primary-light text-primary"
    >
      <span class="material-icons text-[15px]">auto_awesome</span>
    </div>

    <div
      class="min-w-0"
      :class="
        message.role === 'user'
          ? 'max-w-[min(640px,84%)] max-md:max-w-[90%]'
          : 'max-w-[min(720px,88%)] max-md:max-w-[90%] flex-1'
      "
    >
      <div
        class="mb-1.5 flex items-center gap-2 text-xs font-semibold text-foreground"
        :class="message.role === 'user' ? 'justify-end' : ''"
      >
        <span>{{ message.role === 'assistant' ? 'Fabely' : 'You' }}</span>
        <time class="text-[11px] font-normal text-muted">{{ formatTime(message.created_at) }}</time>
      </div>

      <div
        v-if="message.attachments?.length"
        class="mb-2 flex flex-wrap gap-2"
        :class="message.role === 'user' ? 'justify-end' : ''"
      >
        <template v-for="(file, idx) in message.attachments" :key="`${file.name}-${idx}`">
          <button
            v-if="file.kind === 'image'"
            type="button"
            class="group relative cursor-pointer overflow-hidden rounded-control border border-border bg-background p-0 text-left transition-colors hover:border-primary"
            :title="`${file.name} (${formatFileSize(file.size)})`"
            @click="emit('previewAttachment', file)"
          >
            <img :src="file.content" :alt="file.name" class="block max-h-48 max-w-[260px] object-cover" />
            <span class="block truncate border-t border-border bg-surface px-2.5 py-1 text-[11px] text-muted">
              {{ file.name }} · {{ formatFileSize(file.size) }}
            </span>
          </button>

          <button
            v-else
            type="button"
            class="flex cursor-pointer items-center gap-2 rounded-control border border-border bg-surface px-2.5 py-1.5 text-left transition-colors hover:border-primary"
            @click="emit('previewAttachment', file)"
          >
            <UBadge :tone="file.kind === 'binary' ? 'warning' : 'accent'">
              {{ file.kind === 'binary' ? 'BIN' : 'TXT' }}
            </UBadge>
            <span class="max-w-[180px] truncate text-xs font-medium text-text">{{ file.name }}</span>
            <span class="font-[family-name:var(--mono)] text-[10px] text-muted">
              {{ formatFileSize(file.size) }}
            </span>
          </button>
        </template>
      </div>

      <div
        v-if="message.role === 'user'"
        class="markdown-body rounded-[12px_4px_12px_12px] border border-border bg-background px-3.5 py-2.5 shadow-panel"
        @click="handleContentClick"
        v-html="renderMarkdown(message.content)"
      />

      <div v-else class="flex flex-col gap-1">
        <template v-for="(part, index) in normalizedParts" :key="index">
          <div
            v-if="part.type === 'text' && part.text"
            class="markdown-body"
            @click="handleContentClick"
            v-html="renderMarkdown(part.text)"
          />
          <CompToolActivity
            v-else-if="part.type === 'tool'"
            :tool="part.tool"
            :pending-approval="pendingApproval"
            @respond-approval="emit('respondApproval', $event)"
          />
        </template>
      </div>

      <div
        v-if="message.role === 'assistant' && (message.content || normalizedParts.length)"
        class="mt-1.5 flex gap-1.5"
      >
        <button
          type="button"
          class="inline-flex cursor-pointer items-center gap-1 rounded-control px-2 py-1 text-[11px] text-muted transition-colors hover:bg-secondary hover:text-text"
          @click="onCopyClick"
        >
          <span class="material-icons text-[13px]">{{ copied ? 'check' : 'content_copy' }}</span>
          <span>{{ copied ? 'Copied' : 'Copy' }}</span>
        </button>
        <button
          v-if="isLastAssistant"
          type="button"
          class="inline-flex cursor-pointer items-center gap-1 rounded-control px-2 py-1 text-[11px] text-muted transition-colors hover:bg-secondary hover:text-text"
          @click="emit('regenerate')"
        >
          <span class="material-icons text-[13px]">refresh</span>
          <span>Try again</span>
        </button>
      </div>
    </div>

    <div
      v-if="message.role === 'user'"
      class="mt-0.5 grid size-7 shrink-0 place-items-center rounded-control border border-border bg-secondary text-[11px] font-bold text-muted"
    >
      Y
    </div>
  </article>
</template>
