<script setup lang="ts">
withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
    size?: 'sm' | 'md'
    type?: 'button' | 'submit'
    disabled?: boolean
  }>(),
  {
    variant: 'secondary',
    size: 'md',
    type: 'button',
    disabled: false,
  },
)
</script>

<template>
  <button
    :type="type"
    :disabled="disabled"
    class="inline-flex items-center justify-center gap-1.5 rounded-md font-medium cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
    :class="[
      size === 'sm' ? 'h-7 px-2.5 text-[11.5px]' : 'h-[32px] px-3.5 text-[12px]',
      variant === 'primary' &&
        'border border-[var(--accent)] bg-[var(--accent)] text-white font-semibold hover:brightness-105',
      variant === 'secondary' &&
        'border border-[var(--line)] bg-[var(--surface)] text-[var(--ink)] hover:bg-[var(--canvas)]',
      variant === 'ghost' &&
        'border border-transparent bg-transparent text-[var(--accent)] hover:underline',
      variant === 'danger' &&
        'border border-[#d88d95] bg-[#fff2f3] text-[#a6343e] hover:bg-[#fde4e6]',
    ]"
  >
    <slot />
  </button>
</template>
