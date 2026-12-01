<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue?: string
    label?: string
    rows?: number
    placeholder?: string
    hint?: string
    error?: string
    disabled?: boolean
    required?: boolean
  }>(),
  {
    modelValue: '',
    label: '',
    rows: 4,
    placeholder: '',
    hint: '',
    error: '',
    disabled: false,
    required: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <div class="flex w-full flex-col gap-1.5">
    <label v-if="label" class="text-sm font-medium text-text">
      {{ label }}
      <span v-if="required" class="text-danger">*</span>
    </label>

    <textarea
      :value="modelValue"
      :rows="rows"
      :placeholder="placeholder"
      :disabled="disabled"
      class="w-full resize-y rounded-control border bg-surface px-3 py-2 text-sm leading-relaxed text-text outline-none transition-colors placeholder:text-subtle"
      :class="
        error
          ? 'border-danger focus:ring-2 focus:ring-danger/20'
          : 'border-border-strong focus:border-primary focus:ring-2 focus:ring-primary/20'
      "
      @input="emit('update:modelValue', ($event.target as HTMLTextAreaElement).value)"
    />

    <p v-if="error" class="text-xs text-danger">{{ error }}</p>
    <p v-else-if="hint" class="text-xs text-muted">{{ hint }}</p>
  </div>
</template>
