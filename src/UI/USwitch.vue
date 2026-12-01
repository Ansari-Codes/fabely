<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: boolean
    ariaLabel?: string
    compact?: boolean
  }>(),
  {
    ariaLabel: undefined,
    compact: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <label
    class="relative inline-flex shrink-0 cursor-pointer items-center"
    :class="compact ? 'h-4 w-7' : 'h-5 w-9'"
    :aria-label="ariaLabel"
  >
    <input
      type="checkbox"
      :checked="modelValue"
      class="peer sr-only"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
    />
    <span
      class="block size-full rounded-full bg-border-strong transition-colors peer-checked:bg-primary"
    />
    <span
      class="pointer-events-none absolute left-0.5 rounded-full bg-white shadow-xs transition-transform"
      :class="
        compact
          ? 'top-0.5 size-3 peer-checked:translate-x-3'
          : 'top-0.5 size-4 peer-checked:translate-x-4'
      "
    />
  </label>
</template>
