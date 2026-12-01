<script setup lang="ts">
import UTextarea from '@/UI/UTextarea.vue'
import type { Settings } from '@/Utils/general/types'

const props = defineProps<{
  settings: Settings
}>()

const emit = defineEmits<{
  'update:settings': [value: Settings]
}>()
</script>

<template>
  <UTextarea
    label="System prompt"
    :model-value="settings.systemPrompt"
    :rows="9"
    hint="This instruction is sent with each request to your chosen model."
    @update:model-value="emit('update:settings', { ...props.settings, systemPrompt: $event })"
  />
</template>
