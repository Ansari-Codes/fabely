<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import CompMessage from '@/Comps/Chat/CompMessage.vue'
import { formatConversationDate } from '@/Utils/general/format'
import type { ApprovalRequest, Attachment, Message } from '@/Utils/general/types'

const props = defineProps<{
  messages: Message[]
  chatCreatedAt?: string
  busy: boolean
  pendingApproval: ApprovalRequest | null
}>()

const emit = defineEmits<{
  copyMessage: [message: Message]
  regenerate: []
  copyError: [error: unknown]
  respondApproval: [approved: boolean]
  previewAttachment: [attachment: Attachment]
}>()

const listEl = ref<HTMLElement | null>(null)

const lastAssistantId = computed(() => {
  const found = [...props.messages].reverse().find((m) => m.role === 'assistant')
  return found?.id
})

const isThinking = computed(() => {
  if (!props.busy) return false
  const last = props.messages[props.messages.length - 1]
  if (!last || last.role !== 'assistant') return true
  const hasRunningTool = last.parts?.some((p) => p.type === 'tool' && p.tool.status === 'running')
  return !hasRunningTool && !last.content && !last.parts?.length
})

async function scrollToLatest() {
  await nextTick()
  if (listEl.value) {
    listEl.value.scrollTop = listEl.value.scrollHeight
  }
}

defineExpose({ scrollToLatest })
</script>

<template>
  <section
    ref="listEl"
    class="thin-scroll w-full max-w-[880px] flex-1 self-center overflow-y-auto px-8 pt-7 pb-6 max-md:px-4 max-md:pt-5 max-md:pb-4"
  >
    <div class="mb-7 flex items-center gap-3 text-muted">
      <span class="h-px flex-1 bg-border" />
      <small class="text-xs font-medium">{{ formatConversationDate(chatCreatedAt) }}</small>
      <span class="h-px flex-1 bg-border" />
    </div>

    <CompMessage
      v-for="message in messages"
      :key="message.id"
      :message="message"
      :is-last-assistant="message.id === lastAssistantId"
      :pending-approval="pendingApproval"
      @copy-message="emit('copyMessage', $event)"
      @regenerate="emit('regenerate')"
      @copy-error="emit('copyError', $event)"
      @respond-approval="emit('respondApproval', $event)"
      @preview-attachment="emit('previewAttachment', $event)"
    />

    <div v-if="isThinking" class="mt-1 mb-5 flex items-center gap-2 text-xs text-muted">
      <div
        class="grid size-7 shrink-0 place-items-center rounded-control border border-border bg-primary-light text-primary"
      >
        <span class="material-icons text-[15px]">auto_awesome</span>
      </div>
      <span class="flex gap-1">
        <i class="thinking-dot size-1.5 rounded-full bg-primary" />
        <i class="thinking-dot size-1.5 rounded-full bg-primary" />
        <i class="thinking-dot size-1.5 rounded-full bg-primary" />
      </span>
      <span>Thinking…</span>
    </div>
  </section>
</template>
