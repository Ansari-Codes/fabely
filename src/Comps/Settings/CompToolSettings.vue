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
  if (id === 'read_chat') return '◷'
  if (id.includes('file')) return '▤'
  if (id === 'web_search' || id === 'fetch_url') return '⌕'
  if (id === 'open_browser') return '↗'
  if (id.includes('memory')) return '◉'
  return '⌘'
}
</script>

<template>
  <div>
    <div class="mb-5 flex items-center gap-3 max-[430px]:items-start">
      <span
        class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[16px] text-[var(--accent)]"
      >
        ◇
      </span>
      <div>
        <h3 class="m-0 mb-0.5 font-[family-name:var(--display)] text-[14px] font-bold text-[var(--ink)]">
          Tool collection
        </h3>
        <p class="m-0 text-[11.5px] leading-snug text-[var(--muted)]">
          Choose which capabilities the assistant can request.
        </p>
      </div>
      <button
        type="button"
        class="ml-auto cursor-pointer border-0 bg-transparent py-1 text-[11.5px] font-medium text-[var(--accent)] hover:underline"
        @click="showAddForm = !showAddForm"
      >
        {{ showAddForm ? 'Cancel' : '＋ Add tool' }}
      </button>
    </div>

    <div
      v-if="showAddForm"
      class="mb-3 flex flex-col gap-2 rounded-lg border border-[var(--line)] bg-[var(--canvas)] p-3"
    >
      <UInput v-model="newName" compact placeholder="Tool name (e.g. Run tests)" aria-label="New tool name" />
      <UInput
        v-model="newDescription"
        compact
        placeholder="Description for the model (what does this tool do?)"
        aria-label="New tool description"
      />
      <UInput
        v-model="newCommand"
        compact
        placeholder="Optional PowerShell command template (use {{input}})"
        aria-label="Optional tool command"
      />
      <div class="flex justify-end gap-2 pt-1">
        <UButton size="sm" variant="secondary" @click="showAddForm = false">Cancel</UButton>
        <UButton
          size="sm"
          variant="primary"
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
      class="mb-2 flex items-center gap-3 rounded-lg border border-[var(--line)] px-3 py-2.5"
    >
      <div
        class="grid h-7 w-7 shrink-0 place-items-center rounded-md bg-[var(--accent-soft)] text-[14px] text-[var(--accent)]"
      >
        {{ toolIcon(tool.id) }}
      </div>
      <div class="min-w-0 flex-1">
        <div class="flex items-center gap-2 text-[12px] font-semibold text-[var(--ink)]">
          <span>{{ tool.name }}</span>
          <UBadge v-if="tool.builtIn" tone="neutral">BUILT IN</UBadge>
        </div>
        <p class="my-0.5 text-[11px] leading-snug text-[var(--muted)]">{{ tool.description }}</p>
        <span class="font-[family-name:var(--mono)] text-[10px] text-[var(--muted)]">{{ tool.id }}</span>
      </div>

      <button
        v-if="!tool.builtIn"
        type="button"
        :aria-label="`Remove ${tool.name}`"
        class="ml-auto cursor-pointer border-0 bg-transparent text-[17px] text-[var(--muted)] hover:text-[#c24652]"
        @click="emit('removeTool', tool)"
      >
        ×
      </button>

      <USwitch
        :model-value="tool.enabled"
        :aria-label="(tool.enabled ? 'Disable ' : 'Enable ') + tool.name"
        @update:model-value="emit('toggleTool', tool)"
      />
    </div>

    <div class="mt-3 flex gap-2.5 rounded-lg border border-[#ebd8b5] bg-[#fdfaf3] p-3 text-[#7a643c]">
      <span class="shrink-0 text-[13px] text-[#c39c52]">⌑</span>
      <p class="m-0 text-[11px] leading-relaxed">
        <strong>Safety first.</strong> Command execution and file deletion are never automatically approved for destructive or sensitive operations.
      </p>
    </div>
  </div>
</template>
