import type { FactCheckResult, Language, Side, Turn } from '../types'
import type { ChatProvider } from '../providers/types'
import { TAVILY_TOOL_SPEC, tavilySearch } from '../search/tavily'
import { factCheckSystemPrompt } from './prompts'
import { chatWithTools } from './toolLoop'
import type { ToolImpl } from './toolLoop'

export interface FactCheckArgs {
  provider: ChatProvider
  model: string
  apiKey: string
  tavilyKey?: string
  useNativeWebSearch?: boolean
  preferredDomains?: string[]
  proxyBaseUrl?: string
  language: Language
  signal?: AbortSignal
}

export async function runFactCheck(turn: Turn, side: Side, args: FactCheckArgs): Promise<FactCheckResult> {
  const system = factCheckSystemPrompt({
    language: args.language,
    side,
    round: turn.round,
    preferredDomains: args.preferredDomains,
  })
  const userContent =
    args.language === 'zh'
      ? `请核查以下发言中的具体事实声明：\n\n"""\n${turn.content}\n"""`
      : `Fact-check the following utterance:\n\n"""\n${turn.content}\n"""`

  const tools = args.tavilyKey ? [TAVILY_TOOL_SPEC] : []
  const includeDomains =
    args.preferredDomains && args.preferredDomains.length > 0 ? args.preferredDomains : undefined
  const toolImpls: Record<string, ToolImpl> = args.tavilyKey
    ? {
        tavily_search: async (a: Record<string, unknown>) => {
          const q = typeof a.query === 'string' ? a.query : ''
          if (!q) return { results: [] }
          return await tavilySearch(q, args.tavilyKey!, {
            signal: args.signal,
            maxResults: 4,
            includeDomains,
          })
        },
      }
    : {}

  const raw = await chatWithTools(
    args.provider,
    {
      model: args.model,
      system,
      messages: [{ role: 'user', content: userContent }],
      maxTokens: 1500,
      temperature: 0.0,
      enableNativeWebSearch: args.useNativeWebSearch,
      preferredDomains: includeDomains,
    },
    args.apiKey,
    tools,
    toolImpls,
    { signal: args.signal, proxyBaseUrl: args.proxyBaseUrl, maxIterations: 3 },
  )

  const parsed = safeParseJson(raw)
  if (parsed && Array.isArray(parsed.claims)) {
    return {
      claims: parsed.claims.map((raw: unknown) => {
        const c = (raw ?? {}) as Record<string, unknown>
        return {
          claim: String(c.claim ?? ''),
          verdict:
            c.verdict === 'supported' || c.verdict === 'contradicted' || c.verdict === 'unverifiable'
              ? (c.verdict as 'supported' | 'contradicted' | 'unverifiable')
              : 'unverifiable',
          sourceUrl: typeof c.sourceUrl === 'string' ? c.sourceUrl : null,
          note: String(c.note ?? ''),
        }
      }),
    }
  }
  return { claims: [], error: 'fact-check 返回非 JSON 或格式错误' }
}

function safeParseJson(text: string): { claims?: unknown[] } | null {
  if (!text) return null
  // Strip markdown code fences if present.
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim()
  try {
    return JSON.parse(cleaned)
  } catch {
    const start = cleaned.indexOf('{')
    const end = cleaned.lastIndexOf('}')
    if (start >= 0 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1))
      } catch {
        return null
      }
    }
    return null
  }
}
