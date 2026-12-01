<script setup lang="ts">
import { ref } from 'vue'
import UBadge from '@/UI/UBadge.vue'
import UButton from '@/UI/UButton.vue'
import UInput from '@/UI/UInput.vue'
import USwitch from '@/UI/USwitch.vue'
import type { AppTool } from '@/Utils/general/types'

defineProps<{
  tools: AppTool[]
}>()

const emit = defineEmits<{
  toggleTool: [tool: AppTool]
  addTool: [payload: { name: string; description: string; command?: string }]
  removeTool: [tool: AppTool]
}>()

const showAddForm = ref(false)
const newName = ref('')
const newDescription = ref('')
const newCommand = ref('')

function submitAddTool() {
  if (!newName.value.trim() || !newDescription.value.trim()) return
  emit('addTool', {
    name: newName.value.trim(),
    description: newDescription.value.trim(),
    command: newCommand.value.trim() || undefined,
  })
  newName.value = ''
  newDescription.value = ''
  newCommand.value = ''
  showAddForm.value = false
}

function toolIcon(id: string) {
  if (id === 'read_chat') return 'history'
  if (id.includes('file')) return 'description'
  if (id === 'web_search' || id === 'fetch_url') return 'travel_explore'
  if (id === 'open_browser') return 'open_in_new'
  if (id.includes('memory')) return 'psychology'
  return 'terminal'
}
</script>

<template>
  <div class="flex flex-col gap-3">
    <div class="flex items-center justify-between">
      <p class="m-0 text-xs text-muted">Choose which capabilities the assistant can request.</p>
      <UButton mode="outline" :icon="showAddForm ? 'close' : 'add'" @click="showAddForm = !showAddForm">
        {{ showAddForm ? 'Cancel' : 'Add tool' }}
      </UButton>
    </div>

    <div
      v-if="showAddForm"
      class="flex flex-col gap-2.5 rounded-panel border border-border bg-background p-3"
    >
      <UInput v-model="newName" mini placeholder="Tool name (e.g. Run tests)" />
      <UInput v-model="newDescription" mini placeholder="Description for the model (what does this tool do?)" />
      <UInput v-model="newCommand" mini placeholder="Optional PowerShell command template (use {{input}})" />
      <div class="flex justify-end gap-2 pt-1">
        <UButton mode="secondary" @click="showAddForm = false">Cancel</UButton>
        <UButton
          mode="primary"
          :disabled="!newName.trim() || !newDescription.trim()"
          @click="submitAddTool"
        >
          Create tool
        </UButton>
      </div>
    </div>

    <div
      v-for="tool in tools"
      :key="tool.id"
      class="flex items-center gap-3 rounded-panel border border-border bg-surface px-3 py-2.5"
    >
      <div class="grid size-8 shrink-0 place-items-center rounded-control bg-primary-light text-primary">
        <span class="material-icons text-base">{{ toolIcon(tool.id) }}</span>
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2 text-xs font-semibold text-foreground">
          <span>{{ tool.name }}</span>
          <UBadge v-if="tool.builtIn" tone="neutral">BUILT IN</UBadge>
        </div>
        <p class="my-0.5 text-xs leading-snug text-muted">{{ tool.description }}</p>
        <span class="font-[family-name:var(--mono)] text-[10px] text-subtle">{{ tool.id }}</span>
      </div>

      <button
        v-if="!tool.builtIn"
        type="button"
        :aria-label="`Remove ${tool.name}`"
        class="flex size-7 cursor-pointer items-center justify-center rounded-control text-muted hover:bg-secondary hover:text-danger"
        @click="emit('removeTool', tool)"
      >
        <span class="material-icons text-base">delete_outline</span>
      </button>

      <USwitch
        :model-value="tool.enabled"
        :aria-label="(tool.enabled ? 'Disable ' : 'Enable ') + tool.name"
        @update:model-value="emit('toggleTool', tool)"
      />
    </div>

    <div class="flex gap-2.5 rounded-panel border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900">
      <span class="material-icons shrink-0 text-base text-amber-600">shield</span>
      <p class="m-0 leading-relaxed">
        <strong>Safety first.</strong> Command execution and file deletion are never automatically approved for destructive or sensitive operations.
      </p>
    </div>
  </div>
</template>
