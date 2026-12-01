<script setup lang="ts">
import { computed, ref } from 'vue'
import UButton from '@/UI/UButton.vue'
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

const modelOptions = computed(() => {
  const list = [...props.models]
  if (props.settings.defaultModel && !list.includes(props.settings.defaultModel)) {
    list.unshift(props.settings.defaultModel)
  }
  return list.map((m) => ({ label: m, value: m }))
})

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
  <div class="flex flex-col gap-4">
    <UInput
      label="API base URL"
      icon="link"
      :model-value="settings.apiBaseUrl"
      placeholder="https://api.openai.com/v1"
      @update:model-value="patch({ apiBaseUrl: $event })"
    />

    <div class="flex flex-col gap-2">
      <div class="flex items-center justify-between">
        <label class="text-sm font-medium text-text">API keys</label>
        <UButton mode="link" icon="add" @click="addApiKey">Add key</UButton>
      </div>

      <div
        v-for="key in settings.apiKeys"
        :key="key.id"
        class="rounded-panel border border-border bg-background p-3"
      >
        <div class="grid grid-cols-[140px_1fr] gap-2 max-[430px]:grid-cols-1">
          <UInput
            mini
            :model-value="key.label"
            placeholder="Label"
            @update:model-value="updateKey(key.id, 'label', $event)"
          />
          <UInput
            mini
            :type="keyReveal[key.id] ? 'text' : 'password'"
            :model-value="key.value"
            placeholder="Paste an API key"
            @update:model-value="updateKey(key.id, 'value', $event)"
          >
            <template #suffix>
              <button
                type="button"
                class="cursor-pointer text-[11px] font-medium text-muted hover:text-text"
                @click="keyReveal[key.id] = !keyReveal[key.id]"
              >
                {{ keyReveal[key.id] ? 'Hide' : 'Show' }}
              </button>
            </template>
          </UInput>
        </div>

        <div class="mt-2.5 flex items-center justify-between">
          <label class="inline-flex cursor-pointer items-center gap-2 text-xs text-muted">
            <input
              type="radio"
              :checked="settings.activeKeyId === key.id"
              :value="key.id"
              class="size-3.5 accent-primary"
              @change="patch({ activeKeyId: key.id })"
            />
            <span>Use this key</span>
          </label>
          <button
            type="button"
            aria-label="Remove key"
            class="flex size-6 cursor-pointer items-center justify-center rounded text-muted hover:bg-secondary hover:text-danger"
            @click.prevent="removeKey(key.id)"
          >
            <span class="material-icons text-base">delete_outline</span>
          </button>
        </div>
      </div>

      <div
        v-if="!settings.apiKeys.length"
        class="flex items-center gap-2 rounded-panel border border-dashed border-border-strong p-3 text-xs text-muted"
      >
        <span class="material-icons text-lg text-primary">vpn_key</span>
        <span>No API keys yet. Add one to start chatting.</span>
      </div>
    </div>

    <div class="flex flex-col gap-1.5">
      <div class="flex items-center justify-between">
        <label class="text-sm font-medium text-text">Default model</label>
        <UButton mode="link" icon="refresh" @click="emit('refreshModels')">Refresh models</UButton>
      </div>

      <USelect
        searchable
        :model-value="settings.defaultModel"
        :options="modelOptions"
        placeholder="Select a model"
        icon="smart_toy"
        hint="Your API key is stored locally in your SQLite database."
        @update:model-value="patch({ defaultModel: String($event ?? '') })"
      />
    </div>
  </div>
</template>
