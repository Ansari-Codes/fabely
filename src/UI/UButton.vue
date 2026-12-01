<script setup lang="ts">
import { computed } from 'vue'

type ButtonMode = 'primary' | 'secondary' | 'outline' | 'ghost' | 'link' | 'danger'

const props = withDefaults(
  defineProps<{
    mode?: ButtonMode
    mini?: boolean
    icon?: string
    disabled?: boolean
    type?: 'button' | 'submit' | 'reset'
  }>(),
  {
    mode: 'primary',
    mini: false,
    icon: '',
    disabled: false,
    type: 'button',
  },
)

const classes = computed(() => {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 disabled:opacity-50 disabled:pointer-events-none'

  const modes: Record<ButtonMode, string> = {
    primary: 'bg-primary text-white hover:bg-primary-hover',
    secondary: 'bg-secondary text-text hover:bg-secondary-hover',
    outline: 'border border-border-strong bg-transparent text-text hover:bg-secondary',
    ghost: 'bg-transparent text-text hover:bg-secondary',
    link: 'bg-transparent text-primary hover:text-primary-dark hover:underline',
    danger: 'bg-danger text-white hover:brightness-110',
  }

  const sizes = props.mini ? 'size-7 rounded-control' : 'h-8 px-3 rounded-control text-xs'

  return `${base} ${modes[props.mode]} ${sizes}`
})
</script>

<template>
  <button :type="type" :disabled="disabled" :class="classes">
    <span
      v-if="icon"
      class="material-icons shrink-0 select-none"
      :class="mini ? 'text-[10px]' : 'text-[16px]'"
    >
      {{ icon }}
    </span>

    <span v-if="!mini" class="inline-flex min-w-0 flex-1 items-center justify-center">
      <slot />
    </span>
  </button>
</template>
