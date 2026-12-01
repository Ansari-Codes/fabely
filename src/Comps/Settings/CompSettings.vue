<script setup lang="ts">
import CompAPISettings from '@/Comps/Settings/CompAPISettings.vue'
import CompAppearanceSettings from '@/Comps/Settings/CompAppearanceSettings.vue'
import CompDatabaseSettings from '@/Comps/Settings/CompDatabaseSettings.vue'
import CompMemorySettings from '@/Comps/Settings/CompMemorySettings.vue'
import CompSystemPrompt from '@/Comps/Settings/CompSystemPrompt.vue'
import CompToolSettings from '@/Comps/Settings/CompToolSettings.vue'
import UButton from '@/UI/UButton.vue'
import UModal from '@/UI/UModal.vue'
import UTabs, { type TabItem } from '@/UI/UTabs.vue'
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

const tabs: TabItem[] = [
  { id: 'provider', icon: 'smart_toy', label: 'AI Provider' },
  { id: 'appearance', icon: 'palette', label: 'Appearance' },
  { id: 'instructions', icon: 'tune', label: 'Instructions' },
  { id: 'tools', icon: 'construction', label: 'Tools' },
  { id: 'memory', icon: 'psychology', label: 'Memory' },
  { id: 'database', icon: 'storage', label: 'Database' },
]
</script>

<template>
  <UModal
    :model-value="open"
    size="xl"
    title="Settings"
    description="Configure your local AI workspace, tools, memory, and database."
    @update:model-value="!$event && emit('close')"
  >
    <div class="flex min-h-[380px] gap-5 max-md:flex-col">
      <div class="w-44 shrink-0 max-md:w-full">
        <UTabs
          vertical
          :model-value="activeTab"
          :tabs="tabs"
          @update:model-value="emit('update:activeTab', $event)"
        />
      </div>

      <div class="min-w-0 flex-1">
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
      <span v-if="dirty" class="mr-auto flex items-center gap-1.5 text-xs text-muted">
        <span class="size-2 rounded-full bg-amber-500" />
        Unsaved changes
      </span>
      <span v-else class="mr-auto flex items-center gap-1.5 text-xs text-emerald-600">
        <span class="material-icons text-sm">check_circle</span>
        Changes saved locally
      </span>
      <UButton mode="secondary" @click="emit('close')">Close</UButton>
      <UButton mode="primary" icon="save" :disabled="busy || !dirty" @click="emit('save')">
        {{ busy ? 'Saving…' : 'Save changes' }}
      </UButton>
    </template>
  </UModal>
</template>
