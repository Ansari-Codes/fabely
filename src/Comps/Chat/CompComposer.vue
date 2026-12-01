<script setup lang="ts">
import { computed, ref } from 'vue'
import UBadge from '@/UI/UBadge.vue'
import UButton from '@/UI/UButton.vue'
import USelect from '@/UI/USelect.vue'
import USwitch from '@/UI/USwitch.vue'
import { getModelCapabilities } from '@/Utils/ai/models'
import {
  ACCEPTED_ATTACHMENT_TYPES,
  detectAttachmentKind,
  formatFileSize,
  validateAttachment,
} from '@/Utils/files/attachments'
import type { Attachment } from '@/Utils/general/types'

const props = defineProps<{
  draft: string
  selectedModel: string
  models: string[]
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
  addAttachments: [files: Attachment[]]
  removeAttachment: [index: number]
  openReferenceModal: []
  clearReference: []
  loadModels: []
  send: []
  error: [message: string]
}>()

const textareaEl = ref<HTMLTextAreaElement | null>(null)
const fileInputEl = ref<HTMLInputElement | null>(null)

const capabilities = computed(() => getModelCapabilities(props.selectedModel))
const hasUnsupportedImages = computed(
  () => !capabilities.value.images && props.attachments.some((a) => a.kind === 'image'),
)

const modelOptions = computed(() => {
  const list = [...props.models]
  if (props.selectedModel && !list.includes(props.selectedModel)) {
    list.unshift(props.selectedModel)
  }
  return list.map((m) => ({ label: m, value: m }))
})

function focusInput() {
  textareaEl.value?.focus()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
    event.preventDefault()
    emit('send')
  }
}

function readFileAsDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result || ''))
    reader.onerror = () => reject(reader.error || new Error('Failed to read file'))
    reader.readAsDataURL(file)
  })
}

async function processFileList(files: File[]) {
  const accepted: Attachment[] = []
  for (const file of files) {
    const invalidReason = validateAttachment(file, { allowImages: capabilities.value.images })
    if (invalidReason) {
      emit('error', invalidReason)
      continue
    }
    const kind = detectAttachmentKind(file)
    const content = kind === 'text' ? await file.text() : await readFileAsDataUrl(file)
    accepted.push({
      name: file.name || `paste-${Date.now()}`,
      type: file.type || (kind === 'text' ? 'text/plain' : 'application/octet-stream'),
      size: file.size,
      kind,
      content,
    })
  }
  if (accepted.length) emit('addAttachments', accepted)
}

async function onFilesPicked(event: Event) {
  const input = event.target as HTMLInputElement
  await processFileList(Array.from(input.files || []))
  input.value = ''
}

async function onPaste(event: ClipboardEvent) {
  const files = Array.from(event.clipboardData?.files || [])
  if (!files.length) return
  event.preventDefault()
  await processFileList(files)
}

defineExpose({ focusInput, processFileList })
</script>

<template>
  <footer class="w-[min(100%,880px)] shrink-0 self-center px-8 pt-2 pb-4 max-md:px-3 max-md:pb-3">
    <div v-if="attachments.length || chatReference" class="mb-2 flex flex-wrap gap-2">
      <div
        v-for="(file, index) in attachments"
        :key="`${file.name}-${index}`"
        class="flex max-w-[260px] items-center gap-2 rounded-control border border-border bg-surface p-1.5 pr-2 text-xs text-text shadow-panel"
      >
        <img
          v-if="file.kind === 'image'"
          :src="file.content"
          :alt="file.name"
          class="size-8 shrink-0 rounded border border-border object-cover"
        />
        <UBadge v-else :tone="file.kind === 'binary' ? 'warning' : 'accent'">
          {{ file.kind === 'binary' ? 'BIN' : 'TXT' }}
        </UBadge>
        <div class="min-w-0 flex-1">
          <div class="truncate font-medium">{{ file.name }}</div>
          <div class="font-[family-name:var(--mono)] text-[10px] text-muted">
            {{ formatFileSize(file.size) }}
          </div>
        </div>
        <button
          type="button"
          aria-label="Remove attachment"
          class="flex size-5 cursor-pointer items-center justify-center rounded text-muted hover:bg-secondary hover:text-danger"
          @click="emit('removeAttachment', index)"
        >
          <span class="material-icons text-sm">close</span>
        </button>
      </div>

      <div
        v-if="chatReference"
        class="flex max-w-[240px] items-center gap-1.5 rounded-control border border-primary bg-primary-light px-2.5 py-1.5 text-xs text-primary-dark"
      >
        <span class="material-icons text-sm">history</span>
        <span class="truncate font-medium">Chat · {{ chatReference }}</span>
        <button
          type="button"
          aria-label="Remove reference"
          class="cursor-pointer rounded text-primary-dark hover:opacity-75"
          @click="emit('clearReference')"
        >
          <span class="material-icons text-sm">close</span>
        </button>
      </div>
    </div>

    <div
      v-if="hasUnsupportedImages"
      class="mb-2 rounded-control border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs text-amber-800"
    >
      The selected model ({{ selectedModel || 'none' }}) does not support image inputs. Switch to a vision-capable model or remove image attachments.
    </div>

    <div
      class="rounded-panel border border-border-strong bg-surface px-3 pt-2.5 pb-2 shadow-panel focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/15"
    >
      <textarea
        ref="textareaEl"
        :value="draft"
        rows="2"
        placeholder="Ask anything, attach files or paste PNGs, create files, search the web..."
        class="block min-h-[40px] max-h-[150px] w-full resize-y bg-transparent px-1 pb-1.5 text-[13px] leading-relaxed text-text outline-none placeholder:text-subtle"
        @input="emit('update:draft', ($event.target as HTMLTextAreaElement).value)"
        @keydown="onKeydown"
        @paste="onPaste"
      />

      <div class="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-1.5">
        <div class="flex flex-wrap items-center gap-2">
          <div class="w-48 max-md:w-36" @click="emit('loadModels')">
            <USelect
              mini
              searchable
              :model-value="selectedModel"
              :options="modelOptions"
              placeholder="Choose a model"
              icon="smart_toy"
              @update:model-value="emit('update:selectedModel', String($event ?? ''))"
            />
          </div>

          <UBadge v-if="capabilities.images" tone="success" title="Selected model accepts PNG and image attachments">
            Vision
          </UBadge>

          <UButton
            mini
            :mode="thinkingEnabled ? 'primary' : 'outline'"
            icon="psychology"
            title="Toggle thinking"
            @click="emit('update:thinkingEnabled', !thinkingEnabled)"
          />

          <div
            class="flex items-center gap-1.5 text-xs text-muted"
            title="Auto-approve safe tools (restricted/destructive actions always ask)"
          >
            <USwitch
              compact
              :model-value="autoApprove"
              aria-label="Auto-approve safe tools"
              @update:model-value="emit('update:autoApprove', $event)"
            />
            <span class="max-md:hidden">Auto-approve</span>
          </div>
        </div>

        <div class="flex items-center gap-1.5">
          <UButton
            mini
            mode="outline"
            icon="attach_file"
            :title="capabilities.images ? 'Attach text, PNG/images, or binary files' : 'Attach text or binary files'"
            @click="fileInputEl?.click()"
          />
          <input
            ref="fileInputEl"
            type="file"
            multiple
            :accept="ACCEPTED_ATTACHMENT_TYPES"
            class="sr-only"
            @change="onFilesPicked"
          />

          <UButton
            mini
            mode="outline"
            icon="history"
            title="Reference another chat by ID"
            @click="emit('openReferenceModal')"
          />

          <UButton
            mini
            :mode="busy ? 'danger' : 'primary'"
            :icon="busy ? 'stop' : 'arrow_upward'"
            :disabled="!busy && ((!draft.trim() && !attachments.length) || hasUnsupportedImages)"
            :title="busy ? 'Stop generating' : 'Send message'"
            @click="emit('send')"
          />
        </div>
      </div>
    </div>

    <div class="flex items-center gap-1.5 px-1 pt-1.5 text-[11px] text-muted">
      <kbd class="rounded border border-border px-1 py-0.5 font-[family-name:var(--mono)] text-[10px]">
        ↵
      </kbd>
      <span>send</span>
      <span>·</span>
      <span>⇧↵ newline</span>
      <span>·</span>
      <span>paste or drop images &amp; files</span>
      <span class="flex-1" />
      <span class="max-w-[45%] truncate font-[family-name:var(--mono)] text-[11px]">
        {{ selectedModel || 'No model selected' }}
      </span>
    </div>
  </footer>
</template>
