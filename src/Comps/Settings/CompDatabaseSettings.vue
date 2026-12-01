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
  <div>
    <div class="mb-5 flex items-center gap-3 max-[430px]:items-start">
      <span
        class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[16px] text-[var(--accent)]"
      >
        ▤
      </span>
      <div>
        <h3 class="m-0 mb-0.5 font-[family-name:var(--display)] text-[14px] font-bold text-[var(--ink)]">
          Database
        </h3>
        <p class="m-0 text-[11.5px] leading-snug text-[var(--muted)]">
          Choose where Fabely stores chats, settings, and memory.
        </p>
      </div>
    </div>

    <label class="mt-3 mb-1.5 block text-[11.5px] font-semibold text-[var(--ink)]">SQLite database path</label>
    <UInput
      :model-value="settings.databasePath"
      placeholder="database.sqlite"
      aria-label="SQLite database path"
      @update:model-value="emit('update:settings', { ...props.settings, databasePath: $event })"
    />

    <div class="mt-3 flex gap-2.5 rounded-lg border border-[#ebd8b5] bg-[#fdfaf3] p-3 text-[#7a643c]">
      <span class="shrink-0 text-[13px] text-[#c39c52]">↗</span>
      <p class="m-0 text-[11px] leading-relaxed">
        Switching databases keeps the old file intact. Existing data in the selected database is preserved.
      </p>
    </div>

    <div class="flex items-center gap-2 px-0.5 py-3 text-[11px] text-[var(--muted)]">
      <span class="inline-block h-2 w-2 shrink-0 rounded-full bg-[#3f9465]" />
      <span>Connected to <code class="font-[family-name:var(--mono)]">{{ settings.databasePath }}</code></span>
    </div>
  </div>
</template>
