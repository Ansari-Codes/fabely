<script setup lang="ts">
import UInput from '@/UI/UInput.vue'
import type { Settings } from '@/Utils/general/types'

const props = defineProps<{
  settings: Settings
}>()

const emit = defineEmits<{
  'update:settings': [value: Settings]
}>()
</script>

<template>
  <div class="flex flex-col gap-3">
    <UInput
      label="SQLite database path"
      icon="storage"
      :model-value="settings.databasePath"
      placeholder="database.sqlite"
      @update:model-value="emit('update:settings', { ...props.settings, databasePath: $event })"
    />

    <div class="flex gap-2.5 rounded-panel border border-amber-300 bg-amber-50/70 p-3 text-xs text-amber-900">
      <span class="material-icons shrink-0 text-base text-amber-600">swap_horiz</span>
      <p class="m-0 leading-relaxed">
        Switching databases keeps the old file intact. Existing data in the selected database is preserved.
      </p>
    </div>

    <div class="flex items-center gap-2 px-0.5 py-1 text-xs text-muted">
      <span class="inline-block size-2 shrink-0 rounded-full bg-emerald-500" />
      <span>Connected to <code class="font-[family-name:var(--mono)] text-text">{{ settings.databasePath }}</code></span>
    </div>
  </div>
</template>
