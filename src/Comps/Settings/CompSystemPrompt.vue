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
  <div>
    <div class="mb-5 flex items-center gap-3 max-[430px]:items-start">
      <span
        class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[16px] text-[var(--accent)]"
      >
        ¶
      </span>
      <div>
        <h3 class="m-0 mb-0.5 font-[family-name:var(--display)] text-[14px] font-bold text-[var(--ink)]">
          Core instruction
        </h3>
        <p class="m-0 text-[11.5px] leading-snug text-[var(--muted)]">
          Set the tone and context Fabely should bring to every chat.
        </p>
      </div>
    </div>

    <label class="mt-3 mb-1.5 block text-[11.5px] font-semibold text-[var(--ink)]">System prompt</label>
    <UTextarea
      :model-value="settings.systemPrompt"
      :rows="9"
      aria-label="System prompt"
      class="min-h-[175px]"
      @update:model-value="emit('update:settings', { ...props.settings, systemPrompt: $event })"
    />
    <p class="mt-2 mb-0 text-[11px] leading-relaxed text-[var(--muted)]">
      This instruction is sent with each request to your chosen model.
    </p>
  </div>
</template>
