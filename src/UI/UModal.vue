<script setup lang="ts">
import UIconButton from '@/UI/UIconButton.vue'

withDefaults(
  defineProps<{
    open: boolean
    eyebrow?: string
    title: string
    wide?: boolean
  }>(),
  {
    eyebrow: '',
    wide: false,
  },
)

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <Transition name="overlay">
    <div
      v-if="open"
      class="fixed inset-0 z-20 grid place-items-center bg-[#14121b80] p-3 md:p-6"
      @click.self="emit('close')"
    >
      <section
        role="dialog"
        aria-modal="true"
        class="flex w-full flex-col overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--surface)] shadow-[0_20px_60px_#14121b40]"
        :class="wide ? 'max-w-[780px] max-h-[min(670px,95vh)]' : 'max-w-[480px] max-h-[90vh]'"
      >
        <header
          class="flex shrink-0 items-center justify-between border-b border-[var(--line)] px-5"
          :class="wide ? 'h-[62px] md:h-[70px]' : 'h-[56px]'"
        >
          <div>
            <span
              v-if="eyebrow"
              class="block text-[10px] font-bold tracking-[0.12em] uppercase text-[var(--muted)]"
            >
              {{ eyebrow }}
            </span>
            <h2
              class="m-0 font-[family-name:var(--display)] font-bold tracking-[-0.4px] text-[var(--ink)]"
              :class="wide ? 'mt-0.5 text-[18px]' : 'text-[15px]'"
            >
              {{ title }}
            </h2>
          </div>
          <UIconButton aria-label="Close modal" class="text-[22px]" @click="emit('close')">×</UIconButton>
        </header>

        <div class="flex min-h-0 flex-1 flex-col overflow-hidden">
          <slot />
        </div>

        <footer
          v-if="$slots.footer"
          class="flex min-h-[56px] shrink-0 items-center gap-2 border-t border-[var(--line)] px-5"
        >
          <slot name="footer" />
        </footer>
      </section>
    </div>
  </Transition>
</template>
