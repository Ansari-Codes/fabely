export type ModelCapabilities = {
  reasoning: boolean
  images: boolean
  binaryFiles: boolean
  tools: boolean
}

export function supportsReasoningEffort(model: string): boolean {
  return /^(o[134]|gpt-5|deepseek-r|gemini-2\.5|gemini-3|claude-(3-7|sonnet-4|opus-4|fable))/i.test(
    model.trim(),
  )
}

export function supportsImageInput(model: string): boolean {
  const m = model.trim().toLowerCase()
  if (!m) return false
  if (/(embedding|whisper|tts|dall-e|moderation|babbage|davinci)/.test(m)) return false
  return /(gpt-4o|gpt-4\.1|gpt-4\.5|gpt-4-turbo|gpt-4-vision|gpt-5|o1|o3|o4|claude-3|claude-4|claude-sonnet|claude-opus|claude-haiku|claude-fable|gemini|pixtral|llava|qwen.*vl|vision|multimodal|grok-2-vision|mistral-large|llama-3\.2.*vision|llama-4)/i.test(
    m,
  )
}

export function getModelCapabilities(model: string): ModelCapabilities {
  const images = supportsImageInput(model)
  return {
    reasoning: supportsReasoningEffort(model),
    images,
    binaryFiles: true,
    tools: true,
  }
}
