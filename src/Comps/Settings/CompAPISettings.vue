<script setup lang="ts">
import { ref } from 'vue'
import UInput from '@/UI/UInput.vue'
import USelect from '@/UI/USelect.vue'
import type { Settings } from '@/Utils/general/types'

const props = defineProps<{
  settings: Settings
  models: string[]
}>()

const emit = defineEmits<{
  'update:settings': [value: Settings]
  refreshModels: []
}>()

const keyReveal = ref<Record<string, boolean>>({})

function patch(partial: Partial<Settings>) {
  emit('update:settings', { ...props.settings, ...partial })
}

function addApiKey() {
  const nextKeys = [
    ...props.settings.apiKeys,
    { id: crypto.randomUUID(), label: `API key ${props.settings.apiKeys.length + 1}`, value: '' },
  ]
  patch({ apiKeys: nextKeys })
}

function updateKey(id: string, field: 'label' | 'value', val: string) {
  patch({
    apiKeys: props.settings.apiKeys.map((k) => (k.id === id ? { ...k, [field]: val } : k)),
  })
}

function removeKey(id: string) {
  patch({ apiKeys: props.settings.apiKeys.filter((k) => k.id !== id) })
}
</script>

<template>
  <div>
    <div class="mb-5 flex items-center gap-3 max-[430px]:items-start">
      <span
        class="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-[var(--accent-soft)] text-[16px] text-[var(--accent)]"
      >
        ⌘
      </span>
      <div>
        <h3 class="m-0 mb-0.5 font-[family-name:var(--display)] text-[14px] font-bold text-[var(--ink)]">
          AI provider
        </h3>
        <p class="m-0 text-[11.5px] leading-snug text-[var(--muted)]">
          Connect an OpenAI-compatible API to power your conversations.
        </p>
      </div>
    </div>

    <label class="mt-3 mb-1.5 block text-[11.5px] font-semibold text-[var(--ink)]">API base URL</label>
    <UInput
      :model-value="settings.apiBaseUrl"
      placeholder="https://api.openai.com/v1"
      @update:model-value="patch({ apiBaseUrl: $event })"
    />

    <div class="mt-4 flex items-center justify-between">
      <label class="text-[11.5px] font-semibold text-[var(--ink)]">API keys</label>
      <button
        type="button"
        class="cursor-pointer border-0 bg-transparent py-1 text-[11.5px] font-medium text-[var(--accent)] hover:underline"
        @click="addApiKey"
      >
        ＋ Add key
      </button>
    </div>

    <div
      v-for="key in settings.apiKeys"
      :key="key.id"
      class="mt-2 rounded-lg border border-[var(--line)] p-2.5"
    >
      <div class="grid grid-cols-[130px_1fr] gap-2 max-[430px]:grid-cols-1">
        <UInput
          compact
          :model-value="key.label"
          aria-label="Key label"
          placeholder="Label"
          @update:model-value="updateKey(key.id, 'label', $event)"
        />
        <div class="relative">
          <UInput
            compact
            :type="keyReveal[key.id] ? 'text' : 'password'"
            :model-value="key.value"
            placeholder="Paste an API key"
            class="pr-[52px]"
            @update:model-value="updateKey(key.id, 'value', $event)"
          />
          <button
            type="button"
            :aria-label="keyReveal[key.id] ? 'Hide key' : 'Show key'"
            class="absolute top-0 right-1.5 h-8 cursor-pointer border-0 bg-transparent px-1 text-[11px] text-[var(--muted)] hover:text-[var(--ink)]"
            @click="keyReveal[key.id] = !keyReveal[key.id]"
          >
            {{ keyReveal[key.id] ? 'Hide' : 'Show' }}
          </button>
        </div>
      </div>

      <label class="mt-2 ml-0.5 flex items-center gap-1.5 text-[11.5px] text-[var(--muted)]">
        <input
          type="radio"
          :checked="settings.activeKeyId === key.id"
          :value="key.id"
          class="h-3.5 w-3.5 accent-[var(--accent)]"
          @change="patch({ activeKeyId: key.id })"
        />
        <span>Use this key</span>
        <button
          type="button"
          aria-label="Remove key"
          class="ml-auto cursor-pointer border-0 bg-transparent text-[17px] text-[var(--muted)] hover:text-[#c24652]"
          @click.prevent="removeKey(key.id)"
        >
          ×
        </button>
      </label>
    </div>

    <div
      v-if="!settings.apiKeys.length"
      class="mt-2 flex items-center gap-2 rounded-lg border border-dashed border-[var(--line)] p-3 text-[var(--muted)]"
    >
      <span class="text-[18px] text-[var(--accent)]">⌑</span>
      <p class="m-0 text-[11.5px]">No API keys yet. Add one to start chatting.</p>
    </div>

    <div class="mt-4 flex items-center justify-between">
      <label class="text-[11.5px] font-semibold text-[var(--ink)]">Default model</label>
      <button
        type="button"
        class="cursor-pointer border-0 bg-transparent py-1 text-[11.5px] font-medium text-[var(--accent)] hover:underline"
        @click="emit('refreshModels')"
      >
        ↻ Refresh models
      </button>
    </div>

    <div class="mt-1.5">
      <USelect
        :model-value="settings.defaultModel"
        aria-label="Default model"
        @update:model-value="patch({ defaultModel: $event })"
      >
        <option value="">Select a model</option>
        <option v-for="model in models" :key="model" :value="model">{{ model }}</option>
        <option v-if="settings.defaultModel && !models.includes(settings.defaultModel)" :value="settings.defaultModel">
          {{ settings.defaultModel }}
        </option>
      </USelect>
    </div>

    <p class="mt-2 mb-0 text-[11px] leading-relaxed text-[var(--muted)]">
      Your API key is stored locally in your SQLite database.
    </p>
  </div>
</template>
