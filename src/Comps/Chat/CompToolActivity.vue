<script setup lang="ts">
import UBadge from '@/UI/UBadge.vue'
import UButton from '@/UI/UButton.vue'
import type { ApprovalRequest, ToolActivityItem } from '@/Utils/general/types'

defineProps<{
  tool: ToolActivityItem
  pendingApproval: ApprovalRequest | null
}>()

const emit = defineEmits<{
  respondApproval: [approved: boolean]
}>()

function statusTone(status: ToolActivityItem['status']) {
  if (status === 'completed') return 'success'
  if (status === 'denied' || status === 'error') return 'danger'
  if (status === 'awaiting_approval') return 'warning'
  return 'accent'
}

function statusLabel(status: ToolActivityItem['status']) {
  if (status === 'awaiting_approval') return 'Approval needed'
  if (status === 'running') return 'Running'
  if (status === 'completed') return 'Done'
  if (status === 'denied') return 'Denied'
  return 'Failed'
}
</script>

<template>
  <div
    class="my-2.5 rounded-lg border border-[var(--line)] bg-[var(--canvas)] px-3 py-2.5 text-[12px]"
  >
    <div class="flex items-center gap-2">
      <span
        class="h-2 w-2 shrink-0 rounded-full"
        :class="[
          tool.status === 'running' && 'bg-[var(--accent)] animate-pulse',
          tool.status === 'awaiting_approval' && 'bg-[#d49334]',
          tool.status === 'completed' && 'bg-[#3f9465]',
          (tool.status === 'denied' || tool.status === 'error') && 'bg-[#c54954]',
        ]"
      />
      <span class="font-[family-name:var(--mono)] text-[11.5px] font-semibold text-[var(--ink)]">
        {{ tool.toolName }}
      </span>
      <span class="min-w-0 flex-1 truncate text-[12px] text-[var(--muted)]">{{ tool.summary }}</span>
      <UBadge :tone="statusTone(tool.status)">
        {{ statusLabel(tool.status) }}
      </UBadge>
    </div>

    <div
      v-if="tool.status === 'awaiting_approval' && pendingApproval && pendingApproval.toolName === tool.toolName"
      class="mt-2.5 rounded-md border p-3 text-[12px]"
      :class="
        pendingApproval.restricted
          ? 'border-[#e0a2a9] bg-[#fff5f6]'
          : 'border-[#e3d7be] bg-[#fdfaf3]'
      "
    >
      <div class="mb-1 flex items-center gap-2">
        <span class="font-semibold text-[var(--ink)]">Confirm tool execution</span>
        <UBadge v-if="pendingApproval.restricted" tone="danger">Restricted</UBadge>
      </div>
      <p v-if="pendingApproval.reason" class="mb-2 text-[11.5px] text-[#9b3842]">
        {{ pendingApproval.reason }}
      </p>
      <pre
        class="mb-2.5 max-h-32 overflow-auto rounded border border-[var(--line)] bg-[var(--surface)] p-2 font-[family-name:var(--mono)] text-[11px] text-[var(--ink)] whitespace-pre-wrap"
      >{{ pendingApproval.command }}</pre>
      <div class="flex items-center justify-end gap-2">
        <UButton size="sm" variant="secondary" @click="emit('respondApproval', false)">
          Deny
        </UButton>
        <UButton
          size="sm"
          :variant="pendingApproval.restricted ? 'danger' : 'primary'"
          @click="emit('respondApproval', true)"
        >
          Allow once
        </UButton>
      </div>
    </div>

    <details v-if="tool.input || tool.output" class="mt-2">
      <summary class="cursor-pointer select-none text-[11px] font-medium text-[var(--muted)] hover:text-[var(--ink)]">
        Inspect details
      </summary>
      <div class="mt-2 flex flex-col gap-1.5">
        <pre
          v-if="tool.input"
          class="m-0 max-h-28 overflow-auto rounded border border-[var(--line)] bg-[var(--surface)] p-2 font-[family-name:var(--mono)] text-[11px] text-[var(--muted)] whitespace-pre-wrap"
        >Args: {{ tool.input }}</pre>
        <pre
          v-if="tool.output"
          class="m-0 max-h-48 overflow-auto rounded bg-[#1d1b23] p-2.5 font-[family-name:var(--mono)] text-[11px] leading-relaxed text-[#e2dfec] whitespace-pre-wrap"
        >{{ tool.output }}</pre>
      </div>
    </details>
  </div>
</template>
