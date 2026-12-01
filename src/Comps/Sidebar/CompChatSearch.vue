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
    class="flex h-8 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-2 text-muted transition-colors focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20"
  >
    <span class="material-icons shrink-0 text-[15px] select-none">search</span>
    <input
      ref="inputEl"
      :value="modelValue"
      placeholder="Search conversations"
      aria-label="Search conversations"
      class="w-full min-w-0 bg-transparent text-xs text-text outline-none placeholder:text-subtle"
      @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
    />
    <kbd
      class="shrink-0 rounded border border-border bg-background px-1 py-0.5 font-[family-name:var(--mono)] text-[9.5px] leading-none text-muted"
    >
      ⌘F
    </kbd>
  </label>
</template>
