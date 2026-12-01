<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: string
    type?: string
    placeholder?: string
    ariaLabel?: string
    compact?: boolean
  }>(),
  {
    type: 'text',
    placeholder: '',
    ariaLabel: undefined,
    compact: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <input
    :type="type"
    :value="modelValue"
    :placeholder="placeholder"
    :aria-label="ariaLabel"
    class="w-full rounded-md border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] outline-none placeholder:text-[#9c99a6] focus:border-[var(--accent)]"
    :class="compact ? 'min-h-[32px] px-2.5 py-1.5 text-[12px]' : 'min-h-[36px] px-3 py-2 text-[12.5px]'"
    @input="emit('update:modelValue', ($event.target as HTMLInputElement).value)"
  />
</template>
