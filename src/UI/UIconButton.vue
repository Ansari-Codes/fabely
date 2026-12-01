<script setup lang="ts">
withDefaults(
  defineProps<{
    ariaLabel?: string
    title?: string
    disabled?: boolean
  }>(),
  {
    ariaLabel: '',
    title: '',
    disabled: false,
  },
)
</script>

<template>
  <button
    type="button"
    :aria-label="ariaLabel"
    :title="title || ariaLabel"
    :disabled="disabled"
    class="inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-control text-muted transition-colors duration-150 hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-primary focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
  >
    <slot />
  </button>
</template>
