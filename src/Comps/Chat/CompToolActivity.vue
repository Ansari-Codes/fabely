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
  <div class="my-2.5 rounded-panel border border-border bg-background px-3.5 py-2.5 text-xs shadow-panel">
    <div class="flex items-center gap-2">
      <span
        class="size-2 shrink-0 rounded-full"
        :class="[
          tool.status === 'running' && 'bg-primary animate-pulse',
          tool.status === 'awaiting_approval' && 'bg-amber-500',
          tool.status === 'completed' && 'bg-emerald-500',
          (tool.status === 'denied' || tool.status === 'error') && 'bg-danger',
        ]"
      />
      <span class="font-[family-name:var(--mono)] text-xs font-semibold text-foreground">
        {{ tool.toolName }}
      </span>
      <span class="min-w-0 flex-1 truncate text-xs text-muted">{{ tool.summary }}</span>
      <UBadge :tone="statusTone(tool.status)">
        {{ statusLabel(tool.status) }}
      </UBadge>
    </div>

    <div
      v-if="tool.status === 'awaiting_approval' && pendingApproval && pendingApproval.toolName === tool.toolName"
      class="mt-2.5 rounded-control border p-3 text-xs"
      :class="pendingApproval.restricted ? 'border-danger/40 bg-danger/5' : 'border-amber-300 bg-amber-50/70'"
    >
      <div class="mb-1.5 flex items-center gap-2">
        <span class="material-icons text-base" :class="pendingApproval.restricted ? 'text-danger' : 'text-amber-600'">
          {{ pendingApproval.restricted ? 'gpp_maybe' : 'verified_user' }}
        </span>
        <span class="font-semibold text-foreground">Confirm tool execution</span>
        <UBadge v-if="pendingApproval.restricted" tone="danger">Restricted</UBadge>
      </div>
      <p v-if="pendingApproval.reason" class="mb-2 text-xs text-danger">
        {{ pendingApproval.reason }}
      </p>
      <pre
        class="mb-2.5 max-h-32 overflow-auto rounded-control border border-border bg-surface p-2 font-[family-name:var(--mono)] text-[11px] text-text whitespace-pre-wrap"
      >{{ pendingApproval.command }}</pre>
      <div class="flex items-center justify-end gap-2">
        <UButton mode="outline" icon="close" @click="emit('respondApproval', false)">
          Deny
        </UButton>
        <UButton
          :mode="pendingApproval.restricted ? 'danger' : 'primary'"
          icon="check"
          @click="emit('respondApproval', true)"
        >
          Allow once
        </UButton>
      </div>
    </div>

    <details v-if="tool.input || tool.output" class="mt-2">
      <summary class="cursor-pointer select-none text-[11px] font-medium text-muted hover:text-text">
        Inspect details
      </summary>
      <div class="mt-2 flex flex-col gap-1.5">
        <pre
          v-if="tool.input"
          class="m-0 max-h-28 overflow-auto rounded-control border border-border bg-surface p-2 font-[family-name:var(--mono)] text-[11px] text-muted whitespace-pre-wrap"
        >Args: {{ tool.input }}</pre>
        <pre
          v-if="tool.output"
          class="m-0 max-h-48 overflow-auto rounded-control bg-[#1b1e26] p-2.5 font-[family-name:var(--mono)] text-[11px] leading-relaxed text-[#e5e9f0] whitespace-pre-wrap"
        >{{ tool.output }}</pre>
      </div>
    </details>
  </div>
</template>
