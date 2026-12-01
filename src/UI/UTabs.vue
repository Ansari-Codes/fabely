<script setup lang="ts">
export interface TabItem {
  id: string
  label: string
  icon?: string
  badge?: number | string
}

withDefaults(
  defineProps<{
    modelValue: string
    tabs: TabItem[]
    mini?: boolean
    vertical?: boolean
  }>(),
  {
    mini: false,
    vertical: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

function selectTab(id: string) {
  emit('update:modelValue', id)
  emit('change', id)
}
</script>

<template>
  <div
    class="flex rounded-control border border-border bg-background p-1"
    :class="[
      vertical ? 'flex-col gap-0.5' : 'items-center',
      !vertical && (mini ? 'gap-0.5' : 'gap-1'),
    ]"
    role="tablist"
    :aria-orientation="vertical ? 'vertical' : 'horizontal'"
  >
    <button
      v-for="tab in tabs"
      :key="tab.id"
      type="button"
      role="tab"
      :aria-selected="modelValue === tab.id"
      class="flex cursor-pointer items-center gap-2 rounded-control font-medium transition-all duration-150 select-none"
      :class="[
        vertical ? 'w-full justify-start px-2.5 py-2 text-xs' : 'flex-1 justify-center',
        !vertical && (mini ? 'px-2 py-1 text-xs' : 'px-3 py-1.5 text-xs'),
        modelValue === tab.id
          ? 'border border-border/60 bg-surface text-primary-dark shadow-panel'
          : 'border border-transparent text-muted hover:bg-secondary/60 hover:text-text',
      ]"
      @click="selectTab(tab.id)"
    >
      <span v-if="tab.icon" class="material-icons shrink-0" :class="mini ? 'text-[15px]' : 'text-[16px]'">
        {{ tab.icon }}
      </span>
      <span class="truncate">{{ tab.label }}</span>
      <span
        v-if="tab.badge !== undefined"
        class="ml-auto rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-primary-dark"
      >
        {{ tab.badge }}
      </span>
    </button>
  </div>
</template>
