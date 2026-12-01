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
    :class="compact ? 'h-[14px] w-[25px]' : 'h-[17px] w-[29px]'"
    :aria-label="ariaLabel"
  >
    <input
      type="checkbox"
      :checked="modelValue"
      class="sr-only peer"
      @change="emit('update:modelValue', ($event.target as HTMLInputElement).checked)"
    />
    <span
      class="block h-full w-full rounded-full bg-[#d4d1d8] transition-colors peer-checked:bg-[var(--accent)]"
    />
    <span
      class="pointer-events-none absolute left-[2px] rounded-full bg-white shadow-xs transition-transform"
      :class="
        compact
          ? 'top-[2px] h-[10px] w-[10px] peer-checked:translate-x-[11px]'
          : 'top-[3px] h-[11px] w-[11px] peer-checked:translate-x-[12px]'
      "
    />
  </label>
</template>
