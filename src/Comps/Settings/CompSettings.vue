<script setup lang="ts">
import CompAPISettings from '@/Comps/Settings/CompAPISettings.vue'
import CompAppearanceSettings from '@/Comps/Settings/CompAppearanceSettings.vue'
import CompDatabaseSettings from '@/Comps/Settings/CompDatabaseSettings.vue'
import CompMemorySettings from '@/Comps/Settings/CompMemorySettings.vue'
import CompSystemPrompt from '@/Comps/Settings/CompSystemPrompt.vue'
import CompToolSettings from '@/Comps/Settings/CompToolSettings.vue'
import UButton from '@/UI/UButton.vue'
import UModal from '@/UI/UModal.vue'
import type { AppTool, MemoryItem, Settings } from '@/Utils/general/types'

defineProps<{
  open: boolean
  activeTab: string
  settings: Settings
  tools: AppTool[]
  models: string[]
  memories: MemoryItem[]
  dirty: boolean
  busy: boolean
}>()

const emit = defineEmits<{
  close: []
  'update:activeTab': [tab: string]
  'update:settings': [settings: Settings]
  save: []
  refreshModels: []
  toggleTool: [tool: AppTool]
  addTool: [payload: { name: string; description: string; command?: string }]
  removeTool: [tool: AppTool]
  addMemory: [content: string]
  deleteMemory: [id: string]
}>()

const navItems = [
  { id: 'provider', icon: '⌘', label: 'AI provider' },
  { id: 'appearance', icon: '◐', label: 'Appearance' },
  { id: 'instructions', icon: '¶', label: 'Instructions' },
  { id: 'tools', icon: '◇', label: 'Tools' },
  { id: 'memory', icon: '◉', label: 'Memory' },
  { id: 'database', icon: '▤', label: 'Database' },
]
</script>

<template>
  <UModal :open="open" wide eyebrow="YOUR WORKSPACE" title="Settings" @close="emit('close')">
    <div class="flex min-h-0 flex-1 max-md:flex-col">
      <nav
        aria-label="Settings sections"
        class="flex w-[184px] shrink-0 flex-col gap-1 border-r border-[var(--line)] bg-[var(--canvas)] px-3 py-4 max-md:w-full max-md:flex-row max-md:overflow-x-auto max-md:border-r-0 max-md:border-b max-md:px-2.5 max-md:py-2"
      >
        <button
          v-for="item in navItems"
          :key="item.id"
          type="button"
          class="flex h-9 max-md:h-8 shrink-0 cursor-pointer items-center gap-2.5 max-md:gap-1.5 rounded-md border-0 px-2.5 text-left text-[12px]"
          :class="
            activeTab === item.id
              ? 'bg-[var(--accent-soft)] font-semibold text-[var(--accent)]'
              : 'bg-transparent text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--ink)_5%,transparent)] hover:text-[var(--ink)]'
          "
          @click="emit('update:activeTab', item.id)"
        >
          <span
            class="w-4 text-center text-[14px]"
            :class="activeTab === item.id ? 'text-[var(--accent)]' : 'text-[var(--muted)]'"
          >
            {{ item.icon }}
          </span>
          <span>{{ item.label }}</span>
        </button>
      </nav>

      <div class="thin-scroll flex-1 overflow-y-auto px-6 py-5 max-md:px-4 max-md:py-4">
        <CompAPISettings
          v-if="activeTab === 'provider'"
          :settings="settings"
          :models="models"
          @update:settings="emit('update:settings', $event)"
          @refresh-models="emit('refreshModels')"
        />
        <CompAppearanceSettings
          v-else-if="activeTab === 'appearance'"
          :settings="settings"
          @update:settings="emit('update:settings', $event)"
        />
        <CompSystemPrompt
          v-else-if="activeTab === 'instructions'"
          :settings="settings"
          @update:settings="emit('update:settings', $event)"
        />
        <CompToolSettings
          v-else-if="activeTab === 'tools'"
          :tools="tools"
          @toggle-tool="emit('toggleTool', $event)"
          @add-tool="emit('addTool', $event)"
          @remove-tool="emit('removeTool', $event)"
        />
        <CompMemorySettings
          v-else-if="activeTab === 'memory'"
          :settings="settings"
          :memories="memories"
          @update:settings="emit('update:settings', $event)"
          @add-memory="emit('addMemory', $event)"
          @delete-memory="emit('deleteMemory', $event)"
        />
        <CompDatabaseSettings
          v-else
          :settings="settings"
          @update:settings="emit('update:settings', $event)"
        />
      </div>
    </div>

    <template #footer>
      <span v-if="dirty" class="mr-auto flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
        <span class="h-2 w-2 rounded-full bg-[#d99454]" />
        Unsaved changes
      </span>
      <span v-else class="mr-auto flex items-center gap-1.5 text-[11.5px] text-[#3c835c]">
        ✓ Changes saved locally
      </span>
      <UButton variant="secondary" @click="emit('close')">Close</UButton>
      <UButton variant="primary" :disabled="busy || !dirty" @click="emit('save')">
        {{ busy ? 'Saving…' : 'Save changes' }}
      </UButton>
    </template>
  </UModal>
</template>
