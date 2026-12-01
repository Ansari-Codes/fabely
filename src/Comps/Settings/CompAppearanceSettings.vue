<script setup lang="ts">
import UChoice from '@/UI/UChoice.vue'
import UColorPicker from '@/UI/UColorPicker.vue'
import type { AppearanceMode, Settings } from '@/Utils/general/types'

const props = defineProps<{
  settings: Settings
}>()

const emit = defineEmits<{
  'update:settings': [value: Settings]
}>()

const themeOptions = [
  { label: 'Light', value: 'light' },
  { label: 'Dark', value: 'dark' },
  { label: 'System', value: 'system' },
]

function patch(partial: Partial<Settings>) {
  emit('update:settings', { ...props.settings, ...partial })
}
</script>

<template>
  <div class="flex flex-col gap-5">
    <UChoice
      label="Theme"
      layout="btn-row"
      :model-value="settings.appearance"
      :options="themeOptions"
      hint="Choose light, dark, or match your system preference."
      @update:model-value="patch({ appearance: $event as AppearanceMode })"
    />

    <UColorPicker
      label="Accent color"
      :model-value="settings.accent"
      @update:model-value="patch({ accent: $event })"
    />
  </div>
</template>
