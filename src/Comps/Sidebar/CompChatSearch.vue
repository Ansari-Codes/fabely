<script setup lang="ts">
import { ref } from 'vue'

defineProps<{
  modelValue: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()

const inputEl = ref<HTMLInputElement | null>(null)

function focus() {
  inputEl.value?.focus()
}

defineExpose({ focus })
</script>

<template>
  <label
    class="flex h-9 items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-2.5 text-[var(--muted)] focus-within:border-[var(--accent)]"
  >
    <span class="text-[18px] leading-none -rotate-20 select-none">⌕</span>
    <input
      ref="inputEl"
      :value="modelValue"
      placeholder="Search conversations"
      aria-label="Search conversations"
      class="w-full min-w-0 border-0 bg-transparent p-0 text-[12px] text-[var(--ink)] outline-none placeholder:text-[#9c99a6]"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <kbd
      class="shrink-0 rounded border border-[var(--line)] bg-[var(--canvas)] px-1.5 py-0.5 font-[family-name:var(--mono)] text-[10px] text-[var(--muted)]"
    >
      ⌘ F
    </kbd>
  </label>
</template>
