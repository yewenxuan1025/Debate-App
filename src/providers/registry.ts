import { anthropicProvider } from './anthropic'
import { deepseekProvider } from './deepseek'
import { doubaoProvider } from './doubao'
import { geminiProvider } from './gemini'
import { kimiProvider } from './kimi'
import { openaiProvider } from './openai'
import { qwenProvider } from './qwen'
import type { ChatProvider } from './types'

export const providers: ChatProvider[] = [
  anthropicProvider,
  openaiProvider,
  geminiProvider,
  deepseekProvider,
  kimiProvider,
  doubaoProvider,
  qwenProvider,
]

export const providerById: Record<string, ChatProvider> = Object.fromEntries(
  providers.map((p) => [p.id, p]),
)

export function getProvider(id: string): ChatProvider {
  const p = providerById[id]
  if (!p) throw new Error(`Unknown provider: ${id}`)
  return p
}

export interface ModelOption {
  providerId: string
  providerLabel: string
  modelId: string
  modelLabel: string
  supportsTools: boolean
}

export function getAllModelOptions(): ModelOption[] {
  const out: ModelOption[] = []
  for (const p of providers) {
    for (const m of p.models) {
      out.push({
        providerId: p.id,
        providerLabel: p.label,
        modelId: m.id,
        modelLabel: m.label,
        supportsTools: p.supportsTools,
      })
    }
  }
  return out
}
