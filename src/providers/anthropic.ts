import type { ChatProvider, ChatRequest, ChatResponse, Message, ToolCall, ToolSpec } from './types'
import { ProviderError } from './types'

const ANTHROPIC_BASE = 'https://api.anthropic.com/v1/messages'
const ANTHROPIC_VERSION = '2023-06-01'

interface AnthropicContentBlock {
  type: 'text' | 'tool_use'
  text?: string
  id?: string
  name?: string
  input?: Record<string, unknown>
}

interface AnthropicResponse {
  content: AnthropicContentBlock[]
  stop_reason: string
}

// Anthropic's server-side web search tool. Anthropic executes the search
// in the cloud and embeds citations into the final text — we don't see
// tool_use blocks on the client side.
// Docs: https://platform.claude.com/docs/en/agents-and-tools/tool-use/web-search-tool
function buildAnthropicWebSearchTool(preferredDomains?: string[]): Record<string, unknown> {
  const tool: Record<string, unknown> = {
    type: 'web_search_20250305',
    name: 'web_search',
    max_uses: 5,
  }
  if (preferredDomains && preferredDomains.length > 0) {
    tool.allowed_domains = preferredDomains
  }
  return tool
}

function toAnthropicTools(
  tools?: ToolSpec[],
  enableNativeWebSearch?: boolean,
  preferredDomains?: string[],
) {
  const out: Array<Record<string, unknown>> = []
  if (tools) {
    for (const t of tools) {
      out.push({
        name: t.name,
        description: t.description,
        input_schema: t.parameters,
      })
    }
  }
  if (enableNativeWebSearch) {
    out.push(buildAnthropicWebSearchTool(preferredDomains))
  }
  return out.length > 0 ? out : undefined
}

function toAnthropicMessages(messages: Message[]) {
  // Anthropic uses content arrays. Map our normalized roles into Anthropic shape.
  return messages.map((m) => {
    if (m.role === 'tool') {
      return {
        role: 'user' as const,
        content: [
          {
            type: 'tool_result' as const,
            tool_use_id: m.toolCallId!,
            content: m.content,
          },
        ],
      }
    }
    if (m.role === 'assistant' && m.toolCalls && m.toolCalls.length > 0) {
      const blocks: Array<Record<string, unknown>> = []
      if (m.content && m.content.trim().length > 0) {
        blocks.push({ type: 'text', text: m.content })
      }
      for (const tc of m.toolCalls) {
        blocks.push({
          type: 'tool_use',
          id: tc.id,
          name: tc.name,
          input: safeParseArgs(tc.argsJson),
        })
      }
      return { role: 'assistant' as const, content: blocks }
    }
    return {
      role: m.role === 'assistant' ? ('assistant' as const) : ('user' as const),
      content: m.content,
    }
  })
}

function safeParseArgs(s: string): Record<string, unknown> {
  try {
    return JSON.parse(s)
  } catch {
    return {}
  }
}

export const anthropicProvider: ChatProvider = {
  id: 'anthropic',
  label: 'Anthropic Claude',
  supportsTools: true,
  supportsBrowser: 'opt-in',
  supportsNativeWebSearch: true,
  browserNote: '需开启 dangerous-direct-browser-access 头，已自动添加',
  nativeWebSearchNote: 'Claude 服务器侧执行搜索，按搜索量额外计费',
  models: [
    { id: 'claude-opus-4-7', label: 'Claude Opus 4.7', supportsNativeWebSearch: true },
    { id: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6', supportsNativeWebSearch: true },
    { id: 'claude-haiku-4-5-20251001', label: 'Claude Haiku 4.5', supportsNativeWebSearch: true },
    { id: 'claude-3-5-sonnet-latest', label: 'Claude 3.5 Sonnet (legacy)', supportsNativeWebSearch: true },
  ],
  async chat(req: ChatRequest, apiKey: string, signal?: AbortSignal, proxyBaseUrl?: string): Promise<ChatResponse> {
    const url = (proxyBaseUrl ? proxyBaseUrl.replace(/\/$/, '') : '') + ANTHROPIC_BASE
    const body = {
      model: req.model,
      system: req.system,
      messages: toAnthropicMessages(req.messages),
      max_tokens: req.maxTokens ?? 1500,
      temperature: req.temperature ?? 0.7,
      tools: toAnthropicTools(req.tools, req.enableNativeWebSearch, req.preferredDomains),
    }
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': ANTHROPIC_VERSION,
        'anthropic-dangerous-direct-browser-access': 'true',
      },
      body: JSON.stringify(body),
      signal,
    })
    if (!res.ok) {
      const errText = await res.text()
      throw new ProviderError('anthropic', `Anthropic ${res.status}: ${errText}`, res.status)
    }
    const data = (await res.json()) as AnthropicResponse
    let content = ''
    const toolCalls: ToolCall[] = []
    for (const block of data.content || []) {
      if (block.type === 'text' && block.text) content += block.text
      else if (block.type === 'tool_use' && block.id && block.name) {
        toolCalls.push({
          id: block.id,
          name: block.name,
          argsJson: JSON.stringify(block.input ?? {}),
        })
      }
    }
    return {
      content,
      toolCalls,
      finishReason: mapStopReason(data.stop_reason),
    }
  },
}

function mapStopReason(s: string): ChatResponse['finishReason'] {
  if (s === 'end_turn' || s === 'stop_sequence') return 'stop'
  if (s === 'tool_use') return 'tool_use'
  if (s === 'max_tokens') return 'length'
  return 'other'
}
