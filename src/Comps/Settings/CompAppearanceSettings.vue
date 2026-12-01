<script setup lang="ts">
import UInput from '@/UI/UInput.vue'
import type { AppearanceMode, Settings } from '@/Utils/general/types'

const props = defineProps<{
  settings: Settings
}>()

const emit = defineEmits<{
  'update:settings': [value: Settings]
}>()

const themes: AppearanceMode[] = ['light', 'dark', 'system']

function patch(partial: Partial<Settings>) {
  emit('update:settings', { ...props.settings, ...partial })
}
</script>

<template>
  <div>
    <div class="mb-5 flex items-center gap-3 max-[430px]:items-start">
      <span
        class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[16px] text-[var(--accent)]"
      >
        ◐
      </span>
      <div>
        <h3 class="m-0 mb-0.5 font-[family-name:var(--display)] text-[14px] font-bold text-[var(--ink)]">
          Appearance
        </h3>
        <p class="m-0 text-[11.5px] leading-snug text-[var(--muted)]">
          Make the workspace feel like yours.
        </p>
      </div>
    </div>

    <label class="mt-3 mb-2 block text-[11.5px] font-semibold text-[var(--ink)]">Theme</label>
    <div class="grid grid-cols-3 gap-2.5">
      <button
        v-for="theme in themes"
        :key="theme"
        type="button"
        class="relative flex cursor-pointer flex-col items-center gap-2 rounded-lg border bg-[var(--surface)] p-2.5 text-[11.5px] font-medium"
        :class="
          settings.appearance === theme
            ? 'border-[var(--accent)] text-[var(--accent)]'
            : 'border-[var(--line)] text-[var(--muted)] hover:text-[var(--ink)]'
        "
        @click="patch({ appearance: theme })"
      >
        <span
          class="grid h-14 w-full place-items-center rounded border border-[var(--line)] font-[family-name:var(--display)] text-[14px] font-semibold"
          :class="[
            theme === 'light' && 'bg-[#f6f5f2] text-[#555]',
            theme === 'dark' && 'bg-[#26232d] text-[#eee]',
            theme === 'system' && 'bg-[linear-gradient(110deg,#f6f5f2_50%,#26232d_50%)] text-[#857c8f]',
          ]"
        >
          Aa
        </span>
        <span>{{ theme[0].toUpperCase() + theme.slice(1) }}</span>
        <i v-if="settings.appearance === theme" class="absolute top-1.5 right-2 text-[11px] not-italic">✓</i>
      </button>
    </div>

    <label class="mt-5 mb-2 block text-[11.5px] font-semibold text-[var(--ink)]">Accent color</label>
    <div class="flex items-center gap-2.5">
      <input
        type="color"
        :value="settings.accent"
        aria-label="Accent color"
        class="h-9 w-9 cursor-pointer rounded-md border border-[var(--line)] bg-[var(--surface)] p-1"
        @input="patch({ accent: ($event.target as HTMLInputElement).value })"
      />
      <div class="w-[115px]">
        <UInput
          :model-value="settings.accent"
          aria-label="Accent hex code"
          @update:model-value="patch({ accent: $event })"
        />
      </div>
      <span
        class="h-4 w-4 rounded-full border border-[#00000020]"
        :style="{ background: settings.accent }"
      />
    </div>
  </div>
</template>
