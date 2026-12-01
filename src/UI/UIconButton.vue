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
    class="grid h-[30px] w-[30px] shrink-0 place-items-center rounded-lg border-0 bg-transparent p-0 text-[var(--muted)] transition hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] hover:text-[var(--ink)] cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
  >
    <slot />
  </button>
</template>
