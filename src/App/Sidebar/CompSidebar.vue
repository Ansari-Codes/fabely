<script setup lang="ts">
import { ref } from 'vue'
import BaseSidebar from '@/Comps/Sidebar/CompSidebar.vue'
import UButton from '@/UI/UButton.vue'
import UInput from '@/UI/UInput.vue'
import UModal from '@/UI/UModal.vue'
import type { Chat } from '@/Utils/general/types'

defineProps<{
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
  renameChat: [chat: Chat, title: string]
  deleteChat: [chat: Chat]
  'update:search': [value: string]
  openSettings: [tab?: string]
}>()

const sidebarRef = ref<InstanceType<typeof BaseSidebar> | null>(null)
const renamingChat = ref<Chat | null>(null)
const renameDraft = ref('')
const deletingChat = ref<Chat | null>(null)

function openRename(chat: Chat) {
  renamingChat.value = chat
  renameDraft.value = chat.title
}

function submitRename() {
  if (!renamingChat.value || !renameDraft.value.trim()) return
  emit('renameChat', renamingChat.value, renameDraft.value.trim())
  renamingChat.value = null
}

function openDelete(chat: Chat) {
  deletingChat.value = chat
}

function confirmDelete() {
  if (!deletingChat.value) return
  emit('deleteChat', deletingChat.value)
  deletingChat.value = null
}

function focusSearch() {
  sidebarRef.value?.focusSearch()
}

defineExpose({ focusSearch })
</script>

<template>
  <BaseSidebar
    ref="sidebarRef"
    :open="open"
    :chats="chats"
    :current-chat-id="currentChatId"
    :search="search"
    :active-tools-count="activeToolsCount"
    :memory-enabled="memoryEnabled"
    @close="emit('close')"
    @new-chat="emit('newChat')"
    @select-chat="emit('selectChat', $event)"
    @rename-chat="openRename"
    @delete-chat="openDelete"
    @update:search="emit('update:search', $event)"
    @open-settings="emit('openSettings', $event)"
  />

  <UModal :open="Boolean(renamingChat)" title="Rename conversation" @close="renamingChat = null">
    <div class="p-5">
      <label class="mb-1.5 block text-[10px] font-semibold text-[var(--muted)]">Title</label>
      <UInput
        v-model="renameDraft"
        placeholder="Conversation title"
        @keydown.enter.prevent="submitRename"
      />
    </div>
    <template #footer>
      <div class="ml-auto flex gap-2">
        <UButton variant="secondary" @click="renamingChat = null">Cancel</UButton>
        <UButton variant="primary" :disabled="!renameDraft.trim()" @click="submitRename">Save</UButton>
      </div>
    </template>
  </UModal>

  <UModal :open="Boolean(deletingChat)" title="Delete conversation" @close="deletingChat = null">
    <div class="p-5 text-[11px] leading-relaxed text-[var(--muted)]">
      Delete <strong class="text-[var(--ink)]">“{{ deletingChat?.title }}”</strong>? This cannot be undone.
    </div>
    <template #footer>
      <div class="ml-auto flex gap-2">
        <UButton variant="secondary" @click="deletingChat = null">Cancel</UButton>
        <UButton variant="danger" @click="confirmDelete">Delete</UButton>
      </div>
    </template>
  </UModal>
</template>
