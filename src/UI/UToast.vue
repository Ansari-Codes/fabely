<script setup lang="ts">
defineProps<{
  message: string
}>()

const emit = defineEmits<{
  dismiss: []
}>()
</script>

<template>
  <Transition name="toast">
    <div
      v-if="message"
      class="fixed top-[75px] right-6 z-30 flex max-w-[min(460px,calc(100vw-32px))] items-center gap-2.5 rounded-lg border border-[#f0c9ca] bg-[#fff8f6] px-3 py-2.5 text-[11px] text-[#91494f] shadow-[0_8px_28px_#28212a16]"
    >
      <span class="grid h-[17px] w-[17px] shrink-0 place-items-center rounded-full bg-[#f5dcdc] font-bold">
        !
      </span>
      <span class="min-w-0 flex-1 break-words">{{ message }}</span>
      <button
        type="button"
        aria-label="Dismiss error"
        class="ml-auto cursor-pointer border-0 bg-transparent text-[17px] text-inherit"
        @click="emit('dismiss')"
      >
        ×
      </button>
    </div>
  </Transition>
</template>
