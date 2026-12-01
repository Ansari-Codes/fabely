<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, type CSSProperties } from 'vue'

export interface SelectOption {
  label: string
  value: string | number
  disabled?: boolean
}

const props = withDefaults(
  defineProps<{
    modelValue?: string | number | null
    options?: SelectOption[]
    label?: string
    placeholder?: string
    icon?: string
    error?: string
    hint?: string
    disabled?: boolean
    required?: boolean
    mini?: boolean
    searchable?: boolean
  }>(),
  {
    modelValue: null,
    options: () => [],
    label: '',
    placeholder: 'Select an option',
    icon: '',
    error: '',
    hint: '',
    disabled: false,
    required: false,
    mini: false,
    searchable: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string | number | null]
  change: [value: string | number | null]
}>()

const isOpen = ref(false)
const search = ref('')
const selectRef = ref<HTMLElement | null>(null)
const triggerRef = ref<HTMLButtonElement | null>(null)
const dropdownRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const dropdownStyle = ref<CSSProperties>({})

const selectedOption = computed(() =>
  props.options.find((option) => option.value === props.modelValue),
)

const filteredOptions = computed(() => {
  const query = search.value.trim().toLowerCase()
  if (!query) return props.options
  return props.options.filter((option) => option.label.toLowerCase().includes(query))
})

function updatePosition() {
  const rect = triggerRef.value?.getBoundingClientRect()
  if (!rect) return

  const gap = 6
  const edgePadding = 8
  const spaceBelow = window.innerHeight - rect.bottom - edgePadding
  const spaceAbove = rect.top - edgePadding
  const openAbove = spaceBelow < 220 && spaceAbove > spaceBelow

  const availableHeight = openAbove ? spaceAbove : spaceBelow
  const maxHeight = Math.max(120, Math.min(300, availableHeight - gap))
  const desiredWidth = Math.max(rect.width, props.mini ? 210 : rect.width)
  const width = Math.min(desiredWidth, window.innerWidth - edgePadding * 2)
  const left = Math.min(
    Math.max(edgePadding, rect.left),
    window.innerWidth - width - edgePadding,
  )

  dropdownStyle.value = openAbove
    ? {
        position: 'fixed',
        left: `${left}px`,
        bottom: `${window.innerHeight - rect.top + gap}px`,
        width: `${width}px`,
        maxHeight: `${maxHeight}px`,
      }
    : {
        position: 'fixed',
        left: `${left}px`,
        top: `${rect.bottom + gap}px`,
        width: `${width}px`,
        maxHeight: `${maxHeight}px`,
      }
}

function close() {
  isOpen.value = false
  search.value = ''
}

function selectOption(option: SelectOption) {
  if (option.disabled) return
  emit('update:modelValue', option.value)
  emit('change', option.value)
  close()
}

async function toggleDropdown() {
  if (props.disabled) return
  if (isOpen.value) {
    close()
    return
  }

  updatePosition()
  isOpen.value = true
  await nextTick()
  updatePosition()
  if (props.searchable) {
    searchInputRef.value?.focus()
  }
}

function handleDocumentMouseDown(event: MouseEvent) {
  if (!isOpen.value) return
  const target = event.target as Node
  if (selectRef.value?.contains(target) || dropdownRef.value?.contains(target)) {
    return
  }
  close()
}

function handleKeydown(event: KeyboardEvent) {
  if (isOpen.value && event.key === 'Escape') {
    close()
    triggerRef.value?.focus()
  }
}

function handleViewportChange() {
  if (isOpen.value) {
    updatePosition()
  }
}

onMounted(() => {
  document.addEventListener('mousedown', handleDocumentMouseDown)
  document.addEventListener('keydown', handleKeydown)
  window.addEventListener('resize', handleViewportChange)
  window.addEventListener('scroll', handleViewportChange, true)
})

onBeforeUnmount(() => {
  document.removeEventListener('mousedown', handleDocumentMouseDown)
  document.removeEventListener('keydown', handleKeydown)
  window.removeEventListener('resize', handleViewportChange)
  window.removeEventListener('scroll', handleViewportChange, true)
})
</script>

<template>
  <div ref="selectRef" class="relative flex w-full flex-col gap-1">
    <label v-if="label && !mini" class="text-xs font-medium text-text">
      {{ label }}
      <span v-if="required" class="text-danger">*</span>
    </label>

    <button
      ref="triggerRef"
      type="button"
      :disabled="disabled"
      :aria-expanded="isOpen"
      aria-haspopup="listbox"
      class="group flex w-full items-center gap-1.5 rounded-control border bg-surface text-left transition-all duration-150 outline-none"
      :class="[
        error
          ? 'border-danger'
          : isOpen
            ? 'border-primary ring-2 ring-primary/15'
            : 'border-border-strong hover:border-primary/60',
        mini ? 'h-7 px-2' : 'h-8 px-2.5',
        disabled ? 'cursor-not-allowed bg-secondary opacity-50' : 'cursor-pointer',
      ]"
      @click="toggleDropdown"
    >
      <span
        v-if="icon"
        class="material-icons shrink-0 text-muted"
        :class="mini ? 'text-[15px]' : 'text-[17px]'"
      >
        {{ icon }}
      </span>

      <span
        class="min-w-0 flex-1 truncate text-xs"
        :class="selectedOption ? 'text-text' : 'text-subtle'"
      >
        {{ selectedOption?.label || placeholder }}
      </span>

      <span
        class="material-icons shrink-0 text-[16px] text-muted transition-transform duration-200"
        :class="isOpen ? 'rotate-180' : ''"
      >
        expand_more
      </span>
    </button>

    <Teleport to="body">
      <div
        v-if="isOpen"
        ref="dropdownRef"
        :style="dropdownStyle"
        class="z-[9999] flex flex-col overflow-hidden rounded-lg border border-border bg-surface shadow-floating"
      >
        <div v-if="searchable" class="shrink-0 border-b border-border p-1.5">
          <div class="flex items-center gap-1.5 rounded-control bg-background px-2 py-1.5">
            <span class="material-icons text-[16px] text-muted">search</span>
            <input
              ref="searchInputRef"
              v-model="search"
              type="text"
              placeholder="Search options..."
              class="w-full min-w-0 bg-transparent text-xs text-text outline-none placeholder:text-subtle"
            />
          </div>
        </div>

        <div class="thin-scroll min-h-0 flex-1 overflow-y-auto p-1">
          <button
            v-for="option in filteredOptions"
            :key="option.value"
            type="button"
            :disabled="option.disabled"
            role="option"
            :aria-selected="modelValue === option.value"
            class="flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition-colors"
            :class="[
              modelValue === option.value
                ? 'bg-primary-light font-medium text-primary-dark'
                : 'text-text hover:bg-secondary',
              option.disabled ? 'cursor-not-allowed opacity-40' : 'cursor-pointer',
            ]"
            @click="selectOption(option)"
          >
            <span class="flex-1 truncate">{{ option.label }}</span>
            <span v-if="modelValue === option.value" class="material-icons text-[15px] text-primary">
              check
            </span>
          </button>

          <div v-if="filteredOptions.length === 0" class="px-3 py-4 text-center text-xs text-muted">
            No options found
          </div>
        </div>
      </div>
    </Teleport>

    <p v-if="!mini && error" class="text-xs text-danger">{{ error }}</p>
    <p v-else-if="!mini && hint" class="text-xs text-muted">{{ hint }}</p>
  </div>
</template>
