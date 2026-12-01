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
  <div>
    <div class="mb-5 flex items-center gap-3 max-[430px]:items-start">
      <span
        class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[16px] text-[var(--accent)]"
      >
        ◉
      </span>
      <div>
        <h3 class="m-0 mb-0.5 font-[family-name:var(--display)] text-[14px] font-bold text-[var(--ink)]">
          Memory
        </h3>
        <p class="m-0 text-[11.5px] leading-snug text-[var(--muted)]">
          Control whether useful details can carry between conversations.
        </p>
      </div>
    </div>

    <div class="flex items-center gap-3 rounded-lg border border-[var(--line)] p-3">
      <div
        class="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-[var(--accent-soft)] text-[var(--accent)]"
      >
        ✧
      </div>
      <div class="flex-1">
        <strong class="text-[12px] text-[var(--ink)]">Conversation memory</strong>
        <p class="mt-0.5 mb-0 text-[11px] text-[var(--muted)]">
          Memory is stored only in this workspace's database.
        </p>
      </div>
      <USwitch
        :model-value="settings.memoryEnabled"
        aria-label="Enable conversation memory"
        @update:model-value="emit('update:settings', { ...props.settings, memoryEnabled: $event })"
      />
    </div>

    <div class="mt-3 flex gap-2.5 rounded-lg border border-[var(--line)] bg-[var(--accent-soft)] p-3 text-[var(--ink)]">
      <span class="shrink-0 text-[13px] font-bold text-[var(--accent)]">i</span>
      <p class="m-0 text-[11px] leading-relaxed">
        Chat references are shared with the assistant through the <code class="font-[family-name:var(--mono)]">read_chat</code> tool. Full histories are not added to every prompt.
      </p>
    </div>

    <div class="mt-4">
      <label class="mb-1.5 block text-[11.5px] font-semibold text-[var(--ink)]">Saved notes</label>
      <div class="flex gap-2">
        <UInput
          v-model="newMemory"
          compact
          placeholder="Add a note for the assistant to remember..."
          aria-label="New memory note"
          @keydown.enter.prevent="submitMemory"
        />
        <UButton size="sm" variant="primary" :disabled="!newMemory.trim()" @click="submitMemory">
          Add
        </UButton>
      </div>

      <div v-if="memories.length" class="mt-3 flex flex-col gap-1.5">
        <div
          v-for="item in memories"
          :key="item.id"
          class="flex items-start gap-2 rounded-md border border-[var(--line)] px-3 py-2 text-[11.5px]"
        >
          <span class="min-w-0 flex-1 leading-relaxed text-[var(--ink)]">{{ item.content }}</span>
          <span class="shrink-0 font-[family-name:var(--mono)] text-[10px] text-[var(--muted)]">
            {{ formatTime(item.updated_at) }}
          </span>
          <button
            type="button"
            aria-label="Delete memory"
            class="cursor-pointer border-0 bg-transparent text-[15px] text-[var(--muted)] hover:text-[#c24652]"
            @click="emit('deleteMemory', item.id)"
          >
            ×
          </button>
        </div>
      </div>
      <p v-else class="mt-2.5 text-[11px] text-[var(--muted)]">No saved memory notes yet.</p>
    </div>
  </div>
</template>
