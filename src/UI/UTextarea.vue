<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: string
    rows?: number
    placeholder?: string
    ariaLabel?: string
  }>(),
  {
    rows: 4,
    placeholder: '',
    ariaLabel: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <textarea
    :value="modelValue"
    :rows="rows"
    :placeholder="placeholder"
    :aria-label="ariaLabel"
    class="w-full resize-y rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[12.5px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[#9c99a6] focus:border-[var(--accent)]"
    @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
  />
</template>
