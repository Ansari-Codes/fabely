<script setup lang="ts">
import { ref, watch } from 'vue'
import BaseSettings from '@/Comps/Settings/CompSettings.vue'
import { addMemory, deleteMemory, getMemories } from '@/Funs/memory/memory.fun'
import { getSettings, saveSettings } from '@/Funs/settings/save-settings.fun'
import { addTool, toggleTool } from '@/Funs/tools/add-tool.fun'
import { getTools } from '@/Funs/tools/get-tools.fun'
import { removeTool } from '@/Funs/tools/remove-tool.fun'
import type { AppTool, MemoryItem, Settings } from '@/Utils/general/types'

const props = defineProps<{
  open: boolean
  initialTab: string
  settings: Settings
  tools: AppTool[]
  models: string[]
}>()

const emit = defineEmits<{
  close: []
  'update:settings': [value: Settings]
  'update:tools': [value: AppTool[]]
  refreshModels: []
  error: [error: unknown]
}>()

const activeTab = ref(props.initialTab || 'provider')
const dirty = ref(false)
const busy = ref(false)
const memories = ref<MemoryItem[]>([])

watch(
  () => props.open,
  async (isOpen) => {
    if (!isOpen) return
    activeTab.value = props.initialTab || 'provider'
    dirty.value = false
    try {
      const [loadedSettings, loadedTools, loadedMemories] = await Promise.all([
        getSettings(),
        getTools(),
        getMemories(),
      ])
      emit('update:settings', loadedSettings)
      emit('update:tools', loadedTools)
      memories.value = loadedMemories
      if (activeTab.value === 'provider') emit('refreshModels')
    } catch (error) {
      emit('error', error)
    }
  },
)

function selectTab(tab: string) {
  activeTab.value = tab
  if (tab === 'provider') emit('refreshModels')
}

function onEditSettings(next: Settings) {
  emit('update:settings', next)
  dirty.value = true
}

async function onSave() {
  busy.value = true
  try {
    const saved = await saveSettings(props.settings)
    emit('update:settings', saved)
    dirty.value = false
    if (activeTab.value === 'provider') emit('refreshModels')
  } catch (error) {
    emit('error', error)
  } finally {
    busy.value = false
  }
}

async function onToggleTool(tool: AppTool) {
  try {
    const updated = await toggleTool(tool.id, !tool.enabled)
    emit(
      'update:tools',
      props.tools.map((item) => (item.id === tool.id ? updated : item)),
    )
  } catch (error) {
    emit('error', error)
  }
}

async function onAddTool(payload: { name: string; description: string; command?: string }) {
  try {
    const created = await addTool(payload)
    emit('update:tools', [...props.tools, created])
  } catch (error) {
    emit('error', error)
  }
}

async function onRemoveTool(tool: AppTool) {
  if (tool.builtIn) return
  try {
    await removeTool(tool.id)
    emit(
      'update:tools',
      props.tools.filter((item) => item.id !== tool.id),
    )
  } catch (error) {
    emit('error', error)
  }
}

async function onAddMemory(content: string) {
  try {
    const created = await addMemory(content)
    memories.value = [created, ...memories.value]
  } catch (error) {
    emit('error', error)
  }
}

async function onDeleteMemory(id: string) {
  try {
    await deleteMemory(id)
    memories.value = memories.value.filter((item) => item.id !== id)
  } catch (error) {
    emit('error', error)
  }
}
</script>

<template>
  <BaseSettings
    :open="open"
    :active-tab="activeTab"
    :settings="settings"
    :tools="tools"
    :models="models"
    :memories="memories"
    :dirty="dirty"
    :busy="busy"
    @close="emit('close')"
    @update:active-tab="selectTab"
    @update:settings="onEditSettings"
    @save="onSave"
    @refresh-models="emit('refreshModels')"
    @toggle-tool="onToggleTool"
    @add-tool="onAddTool"
    @remove-tool="onRemoveTool"
    @add-memory="onAddMemory"
    @delete-memory="onDeleteMemory"
  />
</template>
