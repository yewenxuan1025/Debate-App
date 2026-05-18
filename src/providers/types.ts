// Provider abstraction. All LLM providers must implement ChatProvider.

export type MessageRole = 'system' | 'user' | 'assistant' | 'tool'

export interface ToolCall {
  id: string
  name: string
  argsJson: string
}

export interface Message {
  role: MessageRole
  content: string
  toolCallId?: string // for role=tool
  toolCalls?: ToolCall[] // for role=assistant when requesting tools
}

export interface ToolSpec {
  name: string
  description: string
  parameters: {
    type: 'object'
    properties: Record<string, { type: string; description?: string }>
    required?: string[]
  }
}

export interface ChatRequest {
  model: string
  system: string
  messages: Message[]
  maxTokens?: number
  temperature?: number
  tools?: ToolSpec[]
  /** When true, the provider injects its native web-search tool (executed server-side). */
  enableNativeWebSearch?: boolean
  /** Domain allowlist hint propagated to provider-native search where supported. */
  preferredDomains?: string[]
}

export interface ChatResponse {
  content: string
  toolCalls: ToolCall[]
  finishReason: 'stop' | 'tool_use' | 'length' | 'other'
}

export type BrowserSupport = 'yes' | 'opt-in' | 'partial' | 'no'

export interface ModelInfo {
  id: string
  label: string
  /** Optional: this specific model supports native web search via provider's server-side tool. */
  supportsNativeWebSearch?: boolean
}

export interface ChatProvider {
  id: string
  label: string
  models: ModelInfo[]
  supportsTools: boolean
  supportsBrowser: BrowserSupport
  /** Whether at least one model in this provider supports a native (server-side) web search tool. */
  supportsNativeWebSearch: boolean
  /** Hint shown in the UI explaining the CORS situation. */
  browserNote?: string
  /** Hint shown in the UI explaining the native web search situation. */
  nativeWebSearchNote?: string
  chat(req: ChatRequest, apiKey: string, signal?: AbortSignal, proxyBaseUrl?: string): Promise<ChatResponse>
}

export class ProviderError extends Error {
  status?: number
  providerId: string
  constructor(providerId: string, message: string, status?: number) {
    super(message)
    this.providerId = providerId
    this.status = status
  }
}
