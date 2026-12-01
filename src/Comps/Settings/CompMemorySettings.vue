<script setup lang="ts">
import { ref } from 'vue'
import UButton from '@/UI/UButton.vue'
import UInput from '@/UI/UInput.vue'
import USwitch from '@/UI/USwitch.vue'
import { formatTime } from '@/Utils/general/format'
import type { MemoryItem, Settings } from '@/Utils/general/types'

const props = defineProps<{
  settings: Settings
  memories: MemoryItem[]
}>()

const emit = defineEmits<{
  'update:settings': [value: Settings]
  addMemory: [content: string]
  deleteMemory: [id: string]
}>()

const newMemory = ref('')

function submitMemory() {
  if (!newMemory.value.trim()) return
  emit('addMemory', newMemory.value.trim())
  newMemory.value = ''
}
</script>

<template>
  <div class="flex flex-col gap-4">
    <div class="flex items-center gap-3 rounded-panel border border-border bg-surface p-3">
      <div class="grid size-8 shrink-0 place-items-center rounded-control bg-primary-light text-primary">
        <span class="material-icons text-base">psychology</span>
      </div>
      <div class="flex-1">
        <strong class="text-xs font-semibold text-foreground">Conversation memory</strong>
        <p class="mt-0.5 mb-0 text-xs text-muted">
          Memory is stored only in this workspace's database.
        </p>
      </div>
      <USwitch
        :model-value="settings.memoryEnabled"
        aria-label="Enable conversation memory"
        @update:model-value="emit('update:settings', { ...props.settings, memoryEnabled: $event })"
      />
    </div>

    <div class="flex gap-2.5 rounded-panel border border-border bg-primary-light p-3 text-xs text-text">
      <span class="material-icons shrink-0 text-base text-primary">info</span>
      <p class="m-0 leading-relaxed">
        Chat references are shared with the assistant through the <code class="font-[family-name:var(--mono)]">read_chat</code> tool. Full histories are not added to every prompt.
      </p>
    </div>

    <div class="flex flex-col gap-2">
      <label class="text-sm font-medium text-text">Saved notes</label>
      <div class="flex gap-2">
        <UInput
          v-model="newMemory"
          mini
          placeholder="Add a note for the assistant to remember..."
          @keydown.enter.prevent="submitMemory"
        />
        <UButton mode="primary" icon="add" :disabled="!newMemory.trim()" @click="submitMemory">
          Add
        </UButton>
      </div>

      <div v-if="memories.length" class="mt-1 flex flex-col gap-1.5">
        <div
          v-for="item in memories"
          :key="item.id"
          class="flex items-start gap-2 rounded-control border border-border bg-background px-3 py-2 text-xs"
        >
          <span class="min-w-0 flex-1 leading-relaxed text-text">{{ item.content }}</span>
          <span class="shrink-0 font-[family-name:var(--mono)] text-[10px] text-muted">
            {{ formatTime(item.updated_at) }}
          </span>
          <button
            type="button"
            aria-label="Delete memory"
            class="flex size-5 cursor-pointer items-center justify-center rounded text-muted hover:bg-secondary hover:text-danger"
            @click="emit('deleteMemory', item.id)"
          >
            <span class="material-icons text-sm">close</span>
          </button>
        </div>
      </div>
      <p v-else class="text-xs text-muted">No saved memory notes yet.</p>
    </div>
  </div>
</template>
