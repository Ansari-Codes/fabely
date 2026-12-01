<script setup lang="ts">
import { computed, ref } from 'vue'
import CompChatSearch from '@/Comps/Sidebar/CompChatSearch.vue'
import UButton from '@/UI/UButton.vue'
import UIconButton from '@/UI/UIconButton.vue'
import { groupChatsByDate } from '@/Utils/chat/grouping'
import { formatTime } from '@/Utils/general/format'
import type { Chat } from '@/Utils/general/types'

const props = defineProps<{
  open: boolean
  chats: Chat[]
  currentChatId?: string | null
  search: string
  activeToolsCount: number
  memoryEnabled: boolean
}>()

const emit = defineEmits<{
  close: []
  newChat: []
  selectChat: [chat: Chat]
  renameChat: [chat: Chat]
  deleteChat: [chat: Chat]
  'update:search': [value: string]
  openSettings: [tab?: string]
}>()

const searchBoxRef = ref<InstanceType<typeof CompChatSearch> | null>(null)
const groupedChats = computed(() => groupChatsByDate(props.chats))

function focusSearch() {
  searchBoxRef.value?.focus()
}

defineExpose({ focusSearch })
</script>

<template>
  <aside
    v-if="open"
    class="max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-20 max-md:w-[min(280px,85vw)] max-md:shadow-floating flex w-[256px] shrink-0 flex-col border-r border-border bg-sidebar px-3 pt-3.5 pb-2.5"
  >
    <div class="mb-3.5 flex h-8 items-center gap-2 px-1">
      <div
        class="grid size-6 place-items-center rounded-control bg-primary text-sm font-bold leading-none text-white"
      >
        f
      </div>
      <span class="text-base font-bold tracking-tight text-foreground">
        fabely
      </span>
      <UIconButton aria-label="Close sidebar" class="ml-auto" @click="emit('close')">
        <span class="material-icons text-[18px]">chevron_left</span>
      </UIconButton>
    </div>

    <UButton mode="primary" icon="add" class="mb-2.5 w-full" @click="emit('newChat')">
      <span class="flex w-full items-center justify-between gap-2">
        <span>New chat</span>
        <kbd class="rounded bg-white/20 px-1.5 py-0.5 font-[family-name:var(--mono)] text-[9.5px] leading-none">
          ⌘K
        </kbd>
      </span>
    </UButton>

    <CompChatSearch
      ref="searchBoxRef"
      :model-value="search"
      @update:model-value="emit('update:search', $event)"
    />

    <div class="mx-1 mt-4 mb-1.5 flex items-center gap-1.5 text-[10.5px] font-semibold tracking-wider uppercase text-muted">
      <span>History</span>
      <span class="rounded bg-secondary px-1.5 py-0.5 font-[family-name:var(--mono)] text-[9.5px] leading-none text-text">
        {{ chats.length }}
      </span>
    </div>

    <div class="thin-scroll min-h-0 flex-1 overflow-y-auto">
      <template v-if="groupedChats.length">
        <section
          v-for="(group, index) in groupedChats"
          :key="group.label"
          :class="index > 0 ? 'mt-3.5' : ''"
        >
          <div class="px-2 pb-1 text-[10.5px] font-medium text-subtle">{{ group.label }}</div>
          <div
            v-for="chat in group.items"
            :key="chat.id"
            class="group relative"
          >
            <button
              type="button"
              class="flex h-8 w-full cursor-pointer items-center gap-2 rounded-control px-2 text-left transition-colors"
              :class="
                currentChatId === chat.id
                  ? 'bg-primary-light font-medium text-primary-dark'
                  : 'text-text hover:bg-secondary'
              "
              @click="emit('selectChat', chat)"
            >
              <span class="flex-1 truncate text-xs">{{ chat.title }}</span>
              <span class="font-[family-name:var(--mono)] text-[10px] text-muted group-hover:opacity-0">
                {{ formatTime(chat.updated_at) }}
              </span>
            </button>
            <div
              class="absolute top-1 right-1 hidden items-center gap-0.5 rounded-md border border-border bg-surface p-0.5 shadow-panel group-hover:flex"
            >
              <button
                type="button"
                aria-label="Rename chat"
                title="Rename"
                class="flex size-5 cursor-pointer items-center justify-center rounded text-muted hover:bg-secondary hover:text-primary"
                @click.stop="emit('renameChat', chat)"
              >
                <span class="material-icons text-[14px]">edit</span>
              </button>
              <button
                type="button"
                aria-label="Delete chat"
                title="Delete"
                class="flex size-5 cursor-pointer items-center justify-center rounded text-muted hover:bg-secondary hover:text-danger"
                @click.stop="emit('deleteChat', chat)"
              >
                <span class="material-icons text-[14px]">delete_outline</span>
              </button>
            </div>
          </div>
        </section>
      </template>
      <div v-else class="px-2 py-3 text-xs leading-relaxed text-muted">
        {{ search ? 'No matching conversations' : 'Your conversations will appear here' }}
      </div>
    </div>

    <div class="border-t border-border pt-2">
      <button
        type="button"
        class="flex h-7 w-full cursor-pointer items-center gap-2 rounded-control px-2 text-left text-xs text-muted transition-colors hover:bg-secondary hover:text-text"
        @click="emit('openSettings', 'tools')"
      >
        <span class="material-icons text-[15px]">construction</span>
        <span>Tools</span>
        <span class="ml-auto font-[family-name:var(--mono)] text-[10.5px]">{{ activeToolsCount }} active</span>
      </button>

      <button
        type="button"
        class="flex h-7 w-full cursor-pointer items-center gap-2 rounded-control px-2 text-left text-xs text-muted transition-colors hover:bg-secondary hover:text-text"
        @click="emit('openSettings', 'memory')"
      >
        <span class="material-icons text-[15px]">psychology</span>
        <span>Memory</span>
        <span
          class="ml-auto mr-1 inline-block size-2 shrink-0 rounded-full"
          :class="memoryEnabled ? 'bg-emerald-500' : 'bg-subtle'"
        />
      </button>

      <div class="mt-2 flex items-center gap-2 border-t border-border px-1 pt-2.5 pb-0.5">
        <div
          class="grid size-7 shrink-0 place-items-center rounded-control bg-primary-light text-xs font-bold text-primary-dark"
        >
          F
        </div>
        <div class="flex min-w-0 flex-1 flex-col">
          <strong class="truncate text-xs font-semibold text-foreground">My workspace</strong>
          <span class="truncate text-[10.5px] text-muted">Private &amp; local</span>
        </div>
        <UIconButton aria-label="Open settings" @click="emit('openSettings', 'provider')">
          <span class="material-icons text-[16px]">settings</span>
        </UIconButton>
      </div>
    </div>
  </aside>
</template>
