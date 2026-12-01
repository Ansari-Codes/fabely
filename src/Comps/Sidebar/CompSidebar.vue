<script setup lang="ts">
import { computed, ref } from 'vue'
import CompChatSearch from '@/Comps/Sidebar/CompChatSearch.vue'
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
    class="max-md:absolute max-md:inset-y-0 max-md:left-0 max-md:z-10 max-md:w-[min(290px,85vw)] max-md:shadow-[8px_0_25px_#211d2922] flex w-[272px] shrink-0 flex-col border-r border-[var(--line)] bg-[var(--sidebar)] px-3.5 pt-5 pb-3"
  >
    <div class="mb-5 flex h-8 items-center gap-2.5 px-1">
      <div
        class="grid h-7 w-7 place-items-center rounded-[8px_8px_8px_3px] bg-[var(--accent)] font-[family-name:var(--display)] text-[19px] font-extrabold leading-none text-white"
      >
        f
      </div>
      <span class="font-[family-name:var(--display)] text-[18px] font-extrabold tracking-[-0.6px] leading-none text-[var(--ink)]">
        fabely
      </span>
      <UIconButton aria-label="Close sidebar" class="ml-auto text-[22px]" @click="emit('close')">
        ‹
      </UIconButton>
    </div>

    <button
      type="button"
      class="mb-3 flex h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-[12.5px] font-semibold text-[var(--ink)] hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
      @click="emit('newChat')"
    >
      <span class="text-[18px] leading-none text-[var(--accent)]">＋</span>
      <span>New chat</span>
      <kbd
        class="ml-auto rounded border border-[var(--line)] bg-[var(--canvas)] px-1.5 py-0.5 font-[family-name:var(--mono)] text-[10px] font-normal text-[var(--muted)]"
      >
        ⌘ K
      </kbd>
    </button>

    <CompChatSearch
      ref="searchBoxRef"
      :model-value="search"
      @update:model-value="emit('update:search', $event)"
    />

    <div class="mx-1.5 mt-5 mb-2 flex items-center gap-1.5 text-[10.5px] font-bold tracking-[0.06em] uppercase text-[var(--muted)]">
      <span>History</span>
      <span class="rounded bg-[color-mix(in_srgb,var(--ink)_7%,transparent)] px-1.5 py-0.5 font-[family-name:var(--mono)] text-[10px] tracking-normal">
        {{ chats.length }}
      </span>
    </div>

    <div class="thin-scroll min-h-0 flex-1 overflow-y-auto">
      <template v-if="groupedChats.length">
        <section
          v-for="(group, index) in groupedChats"
          :key="group.label"
          :class="index > 0 ? 'mt-4' : ''"
        >
          <div class="px-2 pb-1 text-[10.5px] font-medium text-[var(--muted)]">{{ group.label }}</div>
          <div
            v-for="chat in group.items"
            :key="chat.id"
            class="group relative"
          >
            <button
              type="button"
              class="flex h-[34px] w-full cursor-pointer items-center gap-1.5 rounded-md border-0 bg-transparent px-2 text-left text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] hover:text-[var(--ink)]"
              :class="
                currentChatId === chat.id
                  ? 'bg-[var(--surface)] font-medium text-[var(--ink)] shadow-[inset_2px_0_var(--accent)]'
                  : ''
              "
              @click="emit('selectChat', chat)"
            >
              <span class="flex-1 truncate text-[12px]">{{ chat.title }}</span>
              <span class="font-[family-name:var(--mono)] text-[10px] text-[var(--muted)] group-hover:opacity-0">
                {{ formatTime(chat.updated_at) }}
              </span>
            </button>
            <div
              class="absolute top-1 right-1 hidden items-center rounded border border-[var(--line)] bg-[var(--surface)] group-hover:flex"
            >
              <button
                type="button"
                aria-label="Rename chat"
                title="Rename"
                class="h-6 w-6 cursor-pointer border-0 bg-transparent p-0 text-[14px] text-[var(--muted)] hover:text-[var(--accent)]"
                @click.stop="emit('renameChat', chat)"
              >
                ···
              </button>
              <button
                type="button"
                aria-label="Delete chat"
                title="Delete"
                class="h-6 w-6 cursor-pointer border-0 bg-transparent p-0 text-[15px] text-[var(--muted)] hover:text-[#c24652]"
                @click.stop="emit('deleteChat', chat)"
              >
                ×
              </button>
            </div>
          </div>
        </section>
      </template>
      <div v-else class="px-2 py-4 text-[12px] leading-relaxed text-[var(--muted)]">
        {{ search ? 'No matching conversations' : 'Your conversations will appear here' }}
      </div>
    </div>

    <div class="border-t border-[var(--line)] pt-2.5">
      <button
        type="button"
        class="flex h-8 w-full cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 text-left text-[12px] text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] hover:text-[var(--ink)]"
        @click="emit('openSettings', 'tools')"
      >
        <span class="w-4 text-center text-[15px]">◇</span>
        <span>Tools</span>
        <span class="ml-auto font-[family-name:var(--mono)] text-[10.5px]">{{ activeToolsCount }} active</span>
      </button>

      <button
        type="button"
        class="flex h-8 w-full cursor-pointer items-center gap-2 rounded-md border-0 bg-transparent px-2 text-left text-[12px] text-[var(--muted)] hover:bg-[color-mix(in_srgb,var(--ink)_6%,transparent)] hover:text-[var(--ink)]"
        @click="emit('openSettings', 'memory')"
      >
        <span class="w-4 text-center text-[15px]">◉</span>
        <span>Memory</span>
        <span
          class="ml-auto mr-1 inline-block h-2 w-2 shrink-0 rounded-full"
          :class="memoryEnabled ? 'bg-[#3f9465]' : 'bg-[#b5b2bc]'"
        />
      </button>

      <div class="mt-2 flex items-center gap-2.5 border-t border-[var(--line)] px-1 pt-3 pb-0.5">
        <div
          class="grid h-7 w-7 place-items-center rounded-lg bg-[var(--accent-soft)] font-[family-name:var(--display)] text-[12px] font-bold text-[var(--accent)]"
        >
          F
        </div>
        <div class="flex flex-1 flex-col">
          <strong class="text-[11.5px] font-semibold text-[var(--ink)]">My workspace</strong>
          <span class="text-[10px] text-[var(--muted)]">Private &amp; local</span>
        </div>
        <UIconButton aria-label="Open settings" class="text-[15px]" @click="emit('openSettings', 'provider')">
          ⚙
        </UIconButton>
      </div>
    </div>
  </aside>
</template>
