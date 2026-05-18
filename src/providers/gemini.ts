import type { ChatProvider, ChatRequest, ChatResponse, Message, ToolCall, ToolSpec } from './types'
import { ProviderError } from './types'

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta/models'

interface GeminiPart {
  text?: string
  functionCall?: { name: string; args: Record<string, unknown> }
  functionResponse?: { name: string; response: Record<string, unknown> }
}

interface GeminiContent {
  role: 'user' | 'model'
  parts: GeminiPart[]
}

interface GeminiResponse {
  candidates?: Array<{
    content: GeminiContent
    finishReason?: string
  }>
}

function toGeminiTools(tools: ToolSpec[] | undefined, enableNativeWebSearch?: boolean) {
  const out: Array<Record<string, unknown>> = []
  if (tools && tools.length > 0) {
    out.push({
      functionDeclarations: tools.map((t) => ({
        name: t.name,
        description: t.description,
        parameters: t.parameters,
      })),
    })
  }
  if (enableNativeWebSearch) {
    // Gemini's grounding with Google Search.
    // Docs: https://ai.google.dev/gemini-api/docs/google-search
    out.push({ google_search: {} })
  }
  return out.length > 0 ? out : undefined
}

function toGeminiContents(messages: Message[]): GeminiContent[] {
  // Gemini doesn't have a 'tool' role distinct from 'user'. Tool results become user functionResponse parts.
  const out: GeminiContent[] = []
  for (const m of messages) {
    if (m.role === 'tool') {
      let resp: Record<string, unknown>
      try {
        resp = JSON.parse(m.content)
      } catch {
        resp = { result: m.content }
      }
      out.push({
        role: 'user',
        parts: [{ functionResponse: { name: m.toolCallId ?? 'tool', response: resp } }],
      })
      continue
    }
    if (m.role === 'assistant') {
      const parts: GeminiPart[] = []
      if (m.content) parts.push({ text: m.content })
      for (const tc of m.toolCalls ?? []) {
        let args: Record<string, unknown> = {}
        try {
          args = JSON.parse(tc.argsJson)
        } catch {}
        parts.push({ functionCall: { name: tc.name, args } })
      }
      out.push({ role: 'model', parts })
      continue
    }
    out.push({ role: 'user', parts: [{ text: m.content }] })
  }
  return out
}

export const geminiProvider: ChatProvider = {
  id: 'google',
  label: 'Google Gemini',
  supportsTools: true,
  supportsBrowser: 'yes',
  supportsNativeWebSearch: true,
  nativeWebSearchNote: 'Grounding with Google Search，按搜索量计费',
  models: [
    { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash', supportsNativeWebSearch: true },
    { id: 'gemini-2.0-flash-thinking-exp', label: 'Gemini 2.0 Flash Thinking', supportsNativeWebSearch: true },
    { id: 'gemini-1.5-pro', label: 'Gemini 1.5 Pro', supportsNativeWebSearch: true },
    { id: 'gemini-1.5-flash', label: 'Gemini 1.5 Flash', supportsNativeWebSearch: true },
  ],
  async chat(req: ChatRequest, apiKey: string, signal?: AbortSignal, proxyBaseUrl?: string): Promise<ChatResponse> {
    const base = proxyBaseUrl ? proxyBaseUrl.replace(/\/$/, '') + '/v1beta/models' : GEMINI_BASE
    const url = `${base}/${req.model}:generateContent?key=${encodeURIComponent(apiKey)}`
    const body: Record<string, unknown> = {
      systemInstruction: { parts: [{ text: req.system }] },
      contents: toGeminiContents(req.messages),
      generationConfig: {
        maxOutputTokens: req.maxTokens ?? 1500,
        temperature: req.temperature ?? 0.7,
      },
    }
    const tools = toGeminiTools(req.tools, req.enableNativeWebSearch)
    if (tools) body.tools = tools

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal,
    })
    if (!res.ok) {
      const errText = await res.text()
      throw new ProviderError('google', `Gemini ${res.status}: ${errText}`, res.status)
    }
    const data = (await res.json()) as GeminiResponse
    const cand = data.candidates?.[0]
    if (!cand) return { content: '', toolCalls: [], finishReason: 'other' }
    let content = ''
    const toolCalls: ToolCall[] = []
    for (const part of cand.content?.parts ?? []) {
      if (part.text) content += part.text
      if (part.functionCall) {
        toolCalls.push({
          id: `gemini_${Math.random().toString(36).slice(2, 10)}`,
          name: part.functionCall.name,
          argsJson: JSON.stringify(part.functionCall.args ?? {}),
        })
      }
    }
    return {
      content,
      toolCalls,
      finishReason: mapFinish(cand.finishReason),
    }
  },
}

function mapFinish(s?: string): ChatResponse['finishReason'] {
  if (!s) return 'other'
  if (s === 'STOP') return 'stop'
  if (s === 'MAX_TOKENS') return 'length'
  return 'other'
}
