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
      class="fixed top-16 right-6 z-50 flex max-w-[min(460px,calc(100vw-32px))] items-center gap-2.5 rounded-panel border border-danger/30 bg-surface px-3.5 py-2.5 text-xs text-danger shadow-floating"
    >
      <span class="material-icons shrink-0 text-base text-danger">error_outline</span>
      <span class="min-w-0 flex-1 break-words text-text">{{ message }}</span>
      <button
        type="button"
        aria-label="Dismiss error"
        class="ml-auto flex size-6 cursor-pointer items-center justify-center rounded-control text-muted hover:bg-secondary hover:text-text"
        @click="emit('dismiss')"
      >
        <span class="material-icons text-base">close</span>
      </button>
    </div>
  </Transition>
</template>
