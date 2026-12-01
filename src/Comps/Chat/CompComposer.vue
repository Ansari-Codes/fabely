<script setup lang="ts">
import { computed, ref } from 'vue'
import UBadge from '@/UI/UBadge.vue'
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
        class="flex max-w-[260px] items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--surface)] p-1.5 pr-2 text-[11px] text-[var(--ink)]"
      >
        <img
          v-if="file.kind === 'image'"
          :src="file.content"
          :alt="file.name"
          class="h-8 w-8 shrink-0 rounded object-cover border border-[var(--line)]"
        />
        <UBadge v-else :tone="file.kind === 'binary' ? 'warning' : 'accent'">
          {{ file.kind === 'binary' ? 'BIN' : 'TXT' }}
        </UBadge>
        <div class="min-w-0 flex-1">
          <div class="truncate font-medium">{{ file.name }}</div>
          <div class="font-[family-name:var(--mono)] text-[9.5px] text-[var(--muted)]">
            {{ formatFileSize(file.size) }}
          </div>
        </div>
        <button
          type="button"
          aria-label="Remove attachment"
          class="cursor-pointer border-0 bg-transparent px-1 text-[14px] text-[var(--muted)] hover:text-[#c2606c]"
          @click="emit('removeAttachment', index)"
        >
          ×
        </button>
      </div>

      <div
        v-if="chatReference"
        class="flex max-w-[240px] items-center gap-1.5 rounded-lg border border-[var(--accent)] bg-[var(--accent-soft)] px-2.5 py-1.5 text-[11px] text-[var(--accent)]"
      >
        <span>◷</span>
        <span class="truncate font-medium">Chat · {{ chatReference }}</span>
        <button
          type="button"
          aria-label="Remove reference"
          class="cursor-pointer border-0 bg-transparent px-1 text-[14px] text-[var(--accent)]"
          @click="emit('clearReference')"
        >
          ×
        </button>
      </div>
    </div>

    <div
      v-if="hasUnsupportedImages"
      class="mb-2 rounded-md border border-[#ebd8b5] bg-[#fdf4e4] px-3 py-1.5 text-[11.5px] text-[#8d5d1b]"
    >
      The selected model ({{ selectedModel || 'none' }}) does not support image inputs. Switch to a vision-capable model or remove image attachments.
    </div>

    <div
      class="rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 pt-3 pb-2.5 shadow-[0_2px_10px_#1f1e2608] focus-within:border-[var(--accent)]"
    >
      <textarea
        ref="textareaEl"
        :value="draft"
        rows="2"
        placeholder="Ask anything, attach files or paste PNGs, create files, search the web..."
        class="block min-h-[42px] max-h-[160px] w-full resize-y border-0 bg-transparent px-1 pb-2 text-[13px] leading-relaxed text-[var(--ink)] outline-none placeholder:text-[#9c99a6]"
        @input="emit('update:draft', ($event.target as HTMLTextAreaElement).value)"
        @keydown="onKeydown"
        @paste="onPaste"
      />

      <div class="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--line)]">
        <div class="flex flex-wrap items-center gap-2">
          <label
            class="flex h-7 max-w-[210px] items-center gap-1.5 rounded-md border border-[var(--line)] bg-[var(--canvas)] px-2 text-[var(--ink)]"
          >
            <span class="h-1.5 w-1.5 shrink-0 rounded-full bg-[#4ca375]" />
            <select
              :value="selectedModel"
              aria-label="Select model"
              class="w-[150px] max-md:w-[110px] appearance-none truncate border-0 bg-transparent p-0 text-[11.5px] font-medium text-inherit outline-none cursor-pointer"
              @focus="emit('loadModels')"
              @change="emit('update:selectedModel', ($event.target as HTMLSelectElement).value)"
            >
              <option value="" disabled>{{ selectedModel || 'Choose a model' }}</option>
              <option v-if="selectedModel && !models.includes(selectedModel)" :value="selectedModel">
                {{ selectedModel }}
              </option>
              <option v-for="model in models" :key="model" :value="model">{{ model }}</option>
            </select>
            <span class="pointer-events-none text-[12px] text-[var(--muted)]">⌄</span>
          </label>

          <UBadge v-if="capabilities.images" tone="success" title="Selected model accepts PNG and image attachments">
            Vision
          </UBadge>

          <button
            type="button"
            class="h-7 cursor-pointer rounded-md border px-2.5 text-[11.5px] font-medium"
            :class="
              thinkingEnabled
                ? 'border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]'
                : 'border-[var(--line)] bg-transparent text-[var(--muted)] hover:text-[var(--ink)]'
            "
            @click="emit('update:thinkingEnabled', !thinkingEnabled)"
          >
            <span class="mr-1">✳</span>Think
          </button>

          <div
            class="flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]"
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
          <button
            type="button"
            aria-label="Attach files or images"
            :title="capabilities.images ? 'Attach text, PNG/images, or binary files' : 'Attach text or binary files (current model does not support images)'"
            class="grid h-7 w-7 cursor-pointer place-items-center rounded-md border border-[var(--line)] bg-[var(--canvas)] text-[16px] text-[var(--ink)] hover:border-[var(--accent)]"
            @click="fileInputEl?.click()"
          >
            ＋
          </button>
          <input
            ref="fileInputEl"
            type="file"
            multiple
            :accept="ACCEPTED_ATTACHMENT_TYPES"
            class="sr-only"
            @change="onFilesPicked"
          />

          <button
            type="button"
            aria-label="Attach chat reference"
            title="Reference another chat by ID"
            class="grid h-7 w-7 cursor-pointer place-items-center rounded-md border border-[var(--line)] bg-[var(--canvas)] text-[13px] text-[var(--ink)] hover:border-[var(--accent)]"
            @click="emit('openReferenceModal')"
          >
            ◷
          </button>

          <button
            type="button"
            :disabled="!busy && ((!draft.trim() && !attachments.length) || hasUnsupportedImages)"
            :aria-label="busy ? 'Stop generating' : 'Send message'"
            class="grid h-7 min-w-[32px] cursor-pointer place-items-center rounded-md border-0 px-2 text-white disabled:cursor-not-allowed disabled:opacity-40"
            :class="busy ? 'bg-[#c24652] text-[11px]' : 'bg-[var(--accent)] text-[15px] font-bold'"
            @click="emit('send')"
          >
            {{ busy ? '■' : '↑' }}
          </button>
        </div>
      </div>
    </div>

    <div class="flex items-center gap-1.5 px-1 pt-1.5 text-[10.5px] text-[var(--muted)]">
      <kbd class="rounded border border-[var(--line)] px-1 py-[1px] font-[family-name:var(--mono)] text-[9.5px]">
        ↵
      </kbd>
      <span>send</span>
      <span>·</span>
      <span>⇧↵ newline</span>
      <span>·</span>
      <span>paste or drop images &amp; files</span>
      <span class="flex-1" />
      <span class="max-w-[45%] truncate font-[family-name:var(--mono)] text-[10px]">
        {{ selectedModel || 'No model selected' }}
      </span>
    </div>
  </footer>
</template>
