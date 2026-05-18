import type { BrowserSupport, ChatProvider, ChatRequest, ChatResponse, Message, ModelInfo, ToolCall, ToolSpec } from './types'
import { ProviderError } from './types'

interface OpenAIChoiceMessage {
  role: 'assistant'
  content: string | null
  tool_calls?: Array<{
    id: string
    type: 'function'
    function: { name: string; arguments: string }
  }>
}

interface OpenAIResponse {
  choices: Array<{
    message: OpenAIChoiceMessage
    finish_reason: string
  }>
}

function toOpenAITools(tools?: ToolSpec[]) {
  if (!tools || tools.length === 0) return undefined
  return tools.map((t) => ({
    type: 'function' as const,
    function: {
      name: t.name,
      description: t.description,
      parameters: t.parameters,
    },
  }))
}

function toOpenAIMessages(system: string, messages: Message[]) {
  const out: Array<Record<string, unknown>> = [{ role: 'system', content: system }]
  for (const m of messages) {
    if (m.role === 'tool') {
      out.push({ role: 'tool', tool_call_id: m.toolCallId, content: m.content })
      continue
    }
    if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
      out.push({
        role: 'assistant',
        content: m.content || null,
        tool_calls: m.toolCalls.map((tc) => ({
          id: tc.id,
          type: 'function',
          function: { name: tc.name, arguments: tc.argsJson },
        })),
      })
      continue
    }
    out.push({ role: m.role, content: m.content })
  }
  return out
}

export interface OpenAICompatConfig {
  id: string
  label: string
  baseUrl: string // ends with /v1
  models: ModelInfo[]
  supportsTools?: boolean
  supportsBrowser?: BrowserSupport
  supportsNativeWebSearch?: boolean
  browserNote?: string
  nativeWebSearchNote?: string
  authHeader?: string // default Authorization: Bearer
  /**
   * Hook to inject native-search related fields into the request body
   * (e.g. OpenAI's `web_search_options: {}` for search-preview models,
   * or Kimi's `tools: [{type: 'builtin_function', function: {name: '$web_search'}}]`).
   * Receives the model id and current body; mutates it in place.
   */
  applyNativeWebSearch?: (model: string, body: Record<string, unknown>) => void
  /**
   * Map a "virtual" model id (shown to user) to the actual API model id plus
   * extra body fields. Used for things like reasoning_effort variants where
   * the same underlying model has multiple presets.
   */
  modelOverrides?: Record<string, { realModel?: string; bodyExtras?: Record<string, unknown> }>
}

export function createOpenAICompatProvider(cfg: OpenAICompatConfig): ChatProvider {
  return {
    id: cfg.id,
    label: cfg.label,
    models: cfg.models,
    supportsTools: cfg.supportsTools ?? true,
    supportsBrowser: cfg.supportsBrowser ?? 'yes',
    supportsNativeWebSearch: cfg.supportsNativeWebSearch ?? false,
    browserNote: cfg.browserNote,
    nativeWebSearchNote: cfg.nativeWebSearchNote,
    async chat(req: ChatRequest, apiKey: string, signal?: AbortSignal, proxyBaseUrl?: string): Promise<ChatResponse> {
      const base = (proxyBaseUrl ? proxyBaseUrl.replace(/\/$/, '') : '') + cfg.baseUrl.replace(/\/$/, '')
      const url = `${base}/chat/completions`
      const override = cfg.modelOverrides?.[req.model]
      const realModel = override?.realModel ?? req.model
      const body: Record<string, unknown> = {
        model: realModel,
        messages: toOpenAIMessages(req.system, req.messages),
        max_tokens: req.maxTokens ?? 1500,
        temperature: req.temperature ?? 0.7,
      }
      if (override?.bodyExtras) {
        Object.assign(body, override.bodyExtras)
      }
      const tools = toOpenAITools(req.tools)
      if (tools) body.tools = tools
      if (req.enableNativeWebSearch && cfg.applyNativeWebSearch) {
        cfg.applyNativeWebSearch(realModel, body)
      }

      const headers: Record<string, string> = {
        'content-type': 'application/json',
      }
      headers[cfg.authHeader ?? 'Authorization'] = `Bearer ${apiKey}`

      const res = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(body),
        signal,
      })
      if (!res.ok) {
        const errText = await res.text()
        throw new ProviderError(cfg.id, `${cfg.label} ${res.status}: ${errText}`, res.status)
      }
      const data = (await res.json()) as OpenAIResponse
      const choice = data.choices?.[0]
      if (!choice) throw new ProviderError(cfg.id, `${cfg.label}: empty response`)
      const msg = choice.message
      const toolCalls: ToolCall[] = (msg.tool_calls ?? []).map((tc) => ({
        id: tc.id,
        name: tc.function.name,
        argsJson: tc.function.arguments,
      }))
      return {
        content: msg.content ?? '',
        toolCalls,
        finishReason: mapFinish(choice.finish_reason),
      }
    },
  }
}

function mapFinish(s: string): ChatResponse['finishReason'] {
  if (s === 'stop') return 'stop'
  if (s === 'tool_calls') return 'tool_use'
  if (s === 'length') return 'length'
  return 'other'
}
