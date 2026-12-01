<script setup lang="ts">
withDefaults(
  defineProps<{
    tone?: 'neutral' | 'accent' | 'warning' | 'danger' | 'success'
  }>(),
  {
    tone: 'neutral',
  },
)
</script>

<template>
  <span
    class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-[family-name:var(--mono)] text-[10px] font-semibold uppercase tracking-wide"
    :class="[
      tone === 'neutral' && 'border border-border bg-background text-muted',
      tone === 'accent' && 'bg-primary-light text-primary-dark',
      tone === 'warning' && 'border border-amber-300 bg-amber-50 text-amber-800',
      tone === 'danger' && 'border border-rose-300 bg-rose-50 text-rose-700',
      tone === 'success' && 'border border-emerald-300 bg-emerald-50 text-emerald-700',
    ]"
  >
    <slot />
  </span>
</template>
