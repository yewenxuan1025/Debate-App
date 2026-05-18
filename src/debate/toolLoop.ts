import type { ChatProvider, ChatRequest, Message, ToolSpec } from '../providers/types'

export type ToolImpl = (args: Record<string, unknown>) => Promise<unknown>

export interface ToolLoopOptions {
  maxIterations?: number
  signal?: AbortSignal
  proxyBaseUrl?: string
  onToolCall?: (name: string, args: Record<string, unknown>) => void
}

/**
 * Run a chat request that may emit tool calls. Loops until the model emits a
 * final text response (no tool calls) or maxIterations is reached, in which
 * case it makes one final call WITHOUT tools to force a textual answer.
 */
export async function chatWithTools(
  provider: ChatProvider,
  request: ChatRequest,
  apiKey: string,
  tools: ToolSpec[],
  toolImpls: Record<string, ToolImpl>,
  opts: ToolLoopOptions = {},
): Promise<string> {
  const maxIters = opts.maxIterations ?? 4
  let messages: Message[] = [...request.messages]
  const useTools = tools.length > 0 && provider.supportsTools

  for (let i = 0; i < maxIters; i++) {
    const resp = await provider.chat(
      { ...request, messages, tools: useTools ? tools : undefined },
      apiKey,
      opts.signal,
      opts.proxyBaseUrl,
    )
    if (!useTools || resp.toolCalls.length === 0) {
      return resp.content
    }
    messages = [
      ...messages,
      { role: 'assistant', content: resp.content, toolCalls: resp.toolCalls },
    ]
    for (const tc of resp.toolCalls) {
      let args: Record<string, unknown> = {}
      try {
        args = JSON.parse(tc.argsJson || '{}')
      } catch {}
      opts.onToolCall?.(tc.name, args)
      const impl = toolImpls[tc.name]
      let result: unknown
      try {
        result = impl ? await impl(args) : { error: `Unknown tool: ${tc.name}` }
      } catch (e) {
        result = { error: e instanceof Error ? e.message : String(e) }
      }
      messages.push({
        role: 'tool',
        toolCallId: tc.id,
        content: typeof result === 'string' ? result : JSON.stringify(result),
      })
    }
  }
  // Force a final answer without tools.
  const final = await provider.chat(
    { ...request, messages, tools: undefined },
    apiKey,
    opts.signal,
    opts.proxyBaseUrl,
  )
  return final.content
}
