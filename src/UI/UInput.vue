<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue?: string | number
    type?: string
    label?: string
    placeholder?: string
    icon?: string
    error?: string
    hint?: string
    disabled?: boolean
    readonly?: boolean
    required?: boolean
    mini?: boolean
    size?: 'sm' | 'md' | 'lg'
  }>(),
  {
    modelValue: '',
    type: 'text',
    label: '',
    placeholder: '',
    icon: '',
    error: '',
    hint: '',
    disabled: false,
    readonly: false,
    required: false,
    mini: false,
    size: 'sm',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  input: [value: string]
  change: [value: string]
}>()

function handleInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit('update:modelValue', value)
  emit('input', value)
}

function handleChange(event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit('change', value)
}
</script>

<template>
  <div class="flex w-full flex-col gap-1">
    <label v-if="label && !mini" class="text-xs font-medium text-text">
      {{ label }}
      <span v-if="required" class="text-danger">*</span>
    </label>

    <div
      class="flex w-full items-center gap-1.5 rounded-control border bg-surface transition-colors"
      :class="[
        error
          ? 'border-danger focus-within:ring-2 focus-within:ring-danger/20'
          : 'border-border-strong focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20',
        mini ? 'h-7 px-2' : '',
        !mini && size === 'sm' ? 'h-8 px-2.5' : '',
        !mini && size === 'md' ? 'h-9 px-3' : '',
        !mini && size === 'lg' ? 'h-10 px-3.5' : '',
        disabled ? 'cursor-not-allowed bg-secondary opacity-50' : '',
      ]"
    >
      <span
        v-if="icon"
        class="material-icons shrink-0 select-none text-muted"
        :class="mini ? 'text-[15px]' : 'text-[17px]'"
      >
        {{ icon }}
      </span>

      <input
        :type="type"
        :value="modelValue"
        :placeholder="placeholder"
        :disabled="disabled"
        :readonly="readonly"
        :required="required"
        class="w-full min-w-0 bg-transparent text-xs text-text outline-none placeholder:text-subtle"
        @input="handleInput"
        @change="handleChange"
      />

      <span v-if="$slots.suffix" class="shrink-0 text-[11px] text-muted">
        <slot name="suffix" />
      </span>
    </div>

    <p v-if="!mini && error" class="text-[11px] text-danger">{{ error }}</p>
    <p v-else-if="!mini && hint" class="text-[11px] text-muted">{{ hint }}</p>
  </div>
</template>
