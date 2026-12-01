<script setup lang="ts">
import { ref } from 'vue'
import BaseComposer from '@/Comps/Chat/CompComposer.vue'
import UButton from '@/UI/UButton.vue'
import UInput from '@/UI/UInput.vue'
import UModal from '@/UI/UModal.vue'
import type { Attachment, Chat } from '@/Utils/general/types'

defineProps<{
  draft: string
  selectedModel: string
  models: string[]
  chats: Chat[]
  currentChatId?: string | null
  thinkingEnabled: boolean
  autoApprove: boolean
  attachments: Attachment[]
  chatReference: string
  busy: boolean
}>()

const emit = defineEmits<{
  'update:draft': [value: string]
  'update:selectedModel': [value: string]
  'update:thinkingEnabled': [value: boolean]
  'update:autoApprove': [value: boolean]
  'update:chatReference': [value: string]
  addAttachments: [files: Attachment[]]
  removeAttachment: [index: number]
  loadModels: []
  send: []
  error: [message: string]
}>()

const composerRef = ref<InstanceType<typeof BaseComposer> | null>(null)
const refModalOpen = ref(false)
const refInput = ref('')

function openReferenceModal() {
  refInput.value = ''
  refModalOpen.value = true
}

function applyReference(chatId?: string) {
  const chosen = (chatId ?? refInput.value).trim()
  if (chosen) emit('update:chatReference', chosen)
  refModalOpen.value = false
}

function focusInput() {
  composerRef.value?.focusInput()
}

function addFiles(files: File[]) {
  return composerRef.value?.processFileList(files)
}

defineExpose({ focusInput, addFiles })
</script>

<template>
  <BaseComposer
    ref="composerRef"
    :draft="draft"
    :selected-model="selectedModel"
    :models="models"
    :thinking-enabled="thinkingEnabled"
    :auto-approve="autoApprove"
    :attachments="attachments"
    :chat-reference="chatReference"
    :busy="busy"
    @update:draft="emit('update:draft', $event)"
    @update:selected-model="emit('update:selectedModel', $event)"
    @update:thinking-enabled="emit('update:thinkingEnabled', $event)"
    @update:auto-approve="emit('update:autoApprove', $event)"
    @add-attachments="emit('addAttachments', $event)"
    @remove-attachment="emit('removeAttachment', $event)"
    @open-reference-modal="openReferenceModal"
    @clear-reference="emit('update:chatReference', '')"
    @load-models="emit('loadModels')"
    @send="emit('send')"
    @error="emit('error', $event)"
  />

  <UModal :open="refModalOpen" title="Reference a conversation" @close="refModalOpen = false">
    <div class="flex flex-col gap-3 p-5">
      <p class="m-0 text-[12px] leading-relaxed text-[var(--muted)]">
        Enter a chat ID or pick a recent chat. The assistant will use <code class="font-[family-name:var(--mono)]">read_chat</code> to inspect it only when needed.
      </p>
      <UInput
        v-model="refInput"
        placeholder="Paste chat ID..."
        @keydown.enter.prevent="applyReference()"
      />
      <div v-if="chats.filter(c => c.id !== currentChatId).length" class="flex max-h-48 flex-col gap-1.5 overflow-y-auto">
        <button
          v-for="chat in chats.filter(c => c.id !== currentChatId).slice(0, 8)"
          :key="chat.id"
          type="button"
          class="flex cursor-pointer items-center justify-between rounded-md border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-left text-[12px] hover:border-[var(--accent)]"
          @click="applyReference(chat.id)"
        >
          <span class="truncate font-medium text-[var(--ink)]">{{ chat.title }}</span>
          <span class="ml-2 shrink-0 font-[family-name:var(--mono)] text-[10.5px] text-[var(--muted)]">
            #{{ chat.id.slice(0, 8) }}
          </span>
        </button>
      </div>
    </div>
    <template #footer>
      <div class="ml-auto flex gap-2">
        <UButton variant="secondary" @click="refModalOpen = false">Cancel</UButton>
        <UButton variant="primary" :disabled="!refInput.trim()" @click="applyReference()">Attach</UButton>
      </div>
    </template>
  </UModal>
</template>
