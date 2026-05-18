import { nanoid } from 'nanoid'
import type { Language, ModelSelection, PhaseSettings, Role, Side, Turn } from '../types'
import { getProvider } from '../providers/registry'
import type { ChatProvider } from '../providers/types'
import { TAVILY_TOOL_SPEC, tavilySearch } from '../search/tavily'
import { buildHistory } from './histories'
import { debaterSystemPrompt } from './prompts'
import { detectSurrender } from './surrender'
import { chatWithTools } from './toolLoop'
import type { ToolImpl } from './toolLoop'
import { runFactCheck } from './factCheck'
import { runJudge } from './judge'

export type WebSearchBackend = 'auto' | 'tavily' | 'native' | 'off'
export type ResolvedBackend = 'tavily' | 'native' | 'off'

export interface DebateConfig {
  thesis: string
  language: Language
  enableFactCheck: boolean
  webSearchBackend: WebSearchBackend
  preferredDomains: string[]
  selection: Record<Role, ModelSelection>
  apiKeys: Record<string, string | undefined>
  tavilyKey?: string
  proxyBaseUrl?: string
  /** All phases up to and including the one we're about to run. The last one is the active phase. */
  phases: PhaseSettings[]
  /** Existing turns from prior phases (empty for the initial debate). */
  priorTurns: Turn[]
}

/**
 * Decide the actual search backend for one agent call.
 *
 * - 'off'    → never search
 * - 'tavily' → use Tavily if a key is configured; otherwise off
 * - 'native' → use provider native if supported; otherwise off
 * - 'auto'   → prefer native if supported, else Tavily, else off
 */
export function resolveBackend(
  mode: WebSearchBackend,
  providerSupportsNative: boolean,
  tavilyKeyPresent: boolean,
): ResolvedBackend {
  if (mode === 'off') return 'off'
  if (mode === 'tavily') return tavilyKeyPresent ? 'tavily' : 'off'
  if (mode === 'native') return providerSupportsNative ? 'native' : 'off'
  // auto
  if (providerSupportsNative) return 'native'
  if (tavilyKeyPresent) return 'tavily'
  return 'off'
}

export interface EngineCallbacks {
  onStatus?: (status: 'running' | 'completed' | 'aborted' | 'errored', extra?: { error?: string }) => void
  onCurrentActor?: (actor: Role | null, round: number) => void
  onTurnStart?: (round: number, side: Side, phase: number) => void
  onTurnComplete?: (turn: Turn) => void
  onFactCheckPending?: (turnId: string) => void
  onFactCheckComplete?: (turnId: string, result: Turn['factCheck']) => void
  onJudgeComplete?: (result: import('../types').JudgeResult) => void
  onSurrender?: (by: Side) => void
}

function keyFor(providerId: string, apiKeys: Record<string, string | undefined>): string {
  return apiKeys[providerId] ?? ''
}

function getProviderSafe(id: string): ChatProvider {
  return getProvider(id)
}

export async function runDebate(config: DebateConfig, cb: EngineCallbacks, signal: AbortSignal): Promise<void> {
  cb.onStatus?.('running')
  const activePhase = config.phases[config.phases.length - 1]
  const allTurns: Turn[] = [...config.priorTurns]
  let surrenderedBy: Side | null = null
  const factCheckPromises: Promise<void>[] = []

  try {
    for (let round = 1; round <= activePhase.rounds; round++) {
      if (signal.aborted) throw new AbortError()
      // Bull turn
      const bullTurn = await runOneTurn('bull', round, activePhase, allTurns, config, cb, signal)
      allTurns.push(bullTurn)
      cb.onTurnComplete?.(bullTurn)
      maybeFactCheck(bullTurn, 'bull', config, cb, signal, factCheckPromises)
      if (detectSurrender(bullTurn.content)) {
        surrenderedBy = 'bull'
        cb.onSurrender?.('bull')
        break
      }

      if (signal.aborted) throw new AbortError()
      // Bear turn
      const bearTurn = await runOneTurn('bear', round, activePhase, allTurns, config, cb, signal)
      allTurns.push(bearTurn)
      cb.onTurnComplete?.(bearTurn)
      maybeFactCheck(bearTurn, 'bear', config, cb, signal, factCheckPromises)
      if (detectSurrender(bearTurn.content)) {
        surrenderedBy = 'bear'
        cb.onSurrender?.('bear')
        break
      }
    }

    if (signal.aborted) throw new AbortError()
    cb.onCurrentActor?.('judge', allTurns.length > 0 ? allTurns[allTurns.length - 1].round : 0)
    const judgeSel = config.selection.judge
    const judgeProvider = getProviderSafe(judgeSel.provider)
    const judgeResult = await runJudge({
      provider: judgeProvider,
      model: judgeSel.model,
      apiKey: keyFor(judgeSel.provider, config.apiKeys),
      proxyBaseUrl: config.proxyBaseUrl,
      thesis: config.thesis,
      language: config.language,
      turns: allTurns,
      surrenderedBy,
      signal,
    })
    cb.onJudgeComplete?.(judgeResult)
    cb.onCurrentActor?.(null, 0)
    await Promise.allSettled(factCheckPromises)
    cb.onStatus?.('completed')
  } catch (e) {
    if (signal.aborted || isAbort(e)) {
      cb.onStatus?.('aborted')
      return
    }
    cb.onStatus?.('errored', { error: e instanceof Error ? e.message : String(e) })
  }
}

async function runOneTurn(
  side: Side,
  round: number,
  activePhase: PhaseSettings,
  allPrevTurns: Turn[],
  config: DebateConfig,
  cb: EngineCallbacks,
  signal: AbortSignal,
): Promise<Turn> {
  const role: Role = side
  cb.onCurrentActor?.(role, round)
  cb.onTurnStart?.(round, side, activePhase.phase)
  const sel = config.selection[role]
  const provider = getProviderSafe(sel.provider)
  const messages = buildHistory(side, config.thesis, allPrevTurns, config.language, config.phases)
  const system = debaterSystemPrompt({
    thesis: config.thesis,
    side,
    wordLimit: activePhase.wordLimit,
    round,
    totalRounds: activePhase.rounds,
    language: config.language,
    preferredDomains: config.preferredDomains,
  })

  const tavilyKeyPresent = !!config.tavilyKey
  const resolved = resolveBackend(
    config.webSearchBackend,
    provider.supportsNativeWebSearch && provider.supportsTools,
    tavilyKeyPresent,
  )
  const useTavily = resolved === 'tavily' && provider.supportsTools
  const useNative = resolved === 'native'
  const tools = useTavily ? [TAVILY_TOOL_SPEC] : []
  const includeDomains = config.preferredDomains.length > 0 ? config.preferredDomains : undefined

  // Track Tavily queries and errors so we can surface them per turn.
  const tavilyQueries: string[] = []
  let tavilyError: string | undefined

  const toolImpls: Record<string, ToolImpl> = useTavily
    ? {
        tavily_search: async (a: Record<string, unknown>) => {
          const q = typeof a.query === 'string' ? a.query : ''
          if (!q) return { results: [] }
          tavilyQueries.push(q)
          console.log(
            `[Debate][search] ${side} phase=${activePhase.phase} round=${round} → Tavily: "${q}"`,
            includeDomains ? { include_domains: includeDomains } : '',
          )
          try {
            const res = await tavilySearch(q, config.tavilyKey!, {
              signal,
              maxResults: 4,
              includeDomains,
            })
            console.log(`[Debate][search] Tavily returned ${res.results.length} results`)
            return res
          } catch (e) {
            const msg = e instanceof Error ? e.message : String(e)
            tavilyError = msg
            console.warn(`[Debate][search] Tavily call FAILED: ${msg}`)
            return { results: [], error: msg }
          }
        },
      }
    : {}

  if (useNative) {
    console.log(
      `[Debate][search] ${side} phase=${activePhase.phase} round=${round} → native search via ${sel.provider}`,
    )
  } else if (resolved === 'off') {
    console.log(
      `[Debate][search] ${side} phase=${activePhase.phase} round=${round} → no search (resolved off; provider supportsNative=${provider.supportsNativeWebSearch}, tavilyKeyPresent=${tavilyKeyPresent})`,
    )
  }

  const content = await chatWithTools(
    provider,
    {
      model: sel.model,
      system,
      messages,
      maxTokens: Math.max(800, activePhase.wordLimit * 3),
      temperature: 0.8,
      enableNativeWebSearch: useNative,
      preferredDomains: includeDomains,
    },
    keyFor(sel.provider, config.apiKeys),
    tools,
    toolImpls,
    { signal, proxyBaseUrl: config.proxyBaseUrl, maxIterations: 4 },
  )

  return {
    id: nanoid(),
    round,
    phase: activePhase.phase,
    side,
    content: content.trim(),
    modelUsed: `${sel.provider}:${sel.model}`,
    timestamp: Date.now(),
    factCheckStatus: config.enableFactCheck ? 'pending' : undefined,
    searchUsage: {
      backend: resolved,
      queries: useTavily ? tavilyQueries : undefined,
      error: tavilyError,
    },
  }
}

function maybeFactCheck(
  turn: Turn,
  side: Side,
  config: DebateConfig,
  cb: EngineCallbacks,
  signal: AbortSignal,
  collector: Promise<void>[],
) {
  if (!config.enableFactCheck) return
  const sel = config.selection.factChecker
  const provider = getProviderSafe(sel.provider)
  cb.onFactCheckPending?.(turn.id)
  const resolved = resolveBackend(
    config.webSearchBackend,
    provider.supportsNativeWebSearch && provider.supportsTools,
    !!config.tavilyKey,
  )
  const p = runFactCheck(turn, side, {
    provider,
    model: sel.model,
    apiKey: keyFor(sel.provider, config.apiKeys),
    tavilyKey: resolved === 'tavily' ? config.tavilyKey : undefined,
    useNativeWebSearch: resolved === 'native',
    preferredDomains: config.preferredDomains,
    proxyBaseUrl: config.proxyBaseUrl,
    language: config.language,
    signal,
  })
    .then((result) => {
      cb.onFactCheckComplete?.(turn.id, result)
    })
    .catch((e) => {
      const msg = e instanceof Error ? e.message : String(e)
      cb.onFactCheckComplete?.(turn.id, { claims: [], error: msg })
    })
  collector.push(p)
}

class AbortError extends Error {
  constructor() {
    super('aborted')
    this.name = 'AbortError'
  }
}
function isAbort(e: unknown): boolean {
  if (!e) return false
  if (e instanceof DOMException && e.name === 'AbortError') return true
  if (e instanceof Error && (e.name === 'AbortError' || /abort/i.test(e.message))) return true
  return false
}
