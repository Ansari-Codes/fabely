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
      tone === 'neutral' && 'border border-[var(--line)] bg-[var(--canvas)] text-[var(--muted)]',
      tone === 'accent' && 'bg-[var(--accent-soft)] text-[var(--accent)]',
      tone === 'warning' && 'border border-[#ebd8b5] bg-[#fdf4e4] text-[#8d5d1b]',
      tone === 'danger' && 'border border-[#ecc4c8] bg-[#fdebed] text-[#a3333d]',
      tone === 'success' && 'border border-[#c5e2cf] bg-[#eaf5ee] text-[#2f754f]',
    ]"
  >
    <slot />
  </span>
</template>
