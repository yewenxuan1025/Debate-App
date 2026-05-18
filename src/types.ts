// Domain-level types shared across the app.

export type Side = 'bull' | 'bear'
export type Role = 'bull' | 'bear' | 'judge' | 'factChecker'
export type Language = 'zh' | 'en'

export interface FactCheckClaim {
  claim: string
  verdict: 'supported' | 'contradicted' | 'unverifiable'
  sourceUrl: string | null
  note: string
}

export interface FactCheckResult {
  claims: FactCheckClaim[]
  error?: string
}

export type SearchBackend = 'tavily' | 'native' | 'off'

export interface SearchUsage {
  /** What backend the engine actually used for this turn. */
  backend: SearchBackend
  /** Concrete Tavily queries observed (native is server-side and opaque). */
  queries?: string[]
  /** Last error from the search backend, if any (e.g. Tavily 401 / CORS). */
  error?: string
}

export interface Turn {
  id: string
  /** 1-indexed round within the current phase. */
  round: number
  /** 1 = initial debate, 2+ = continuation phases. */
  phase: number
  side: Side
  content: string
  modelUsed: string // "providerId:modelId"
  timestamp: number
  factCheck?: FactCheckResult
  factCheckStatus?: 'pending' | 'done' | 'error'
  searchUsage?: SearchUsage
}

/**
 * Configuration for one debate phase (initial or continuation).
 * Phase 1 uses the original thesis; phase 2+ can include supplemental material.
 */
export interface PhaseSettings {
  phase: number
  rounds: number
  wordLimit: number
  supplementalMaterial?: string
}

export interface JudgeResult {
  winner: 'bull' | 'bear' | 'draw'
  confidence: number
  bullKeyArguments: string[]
  bearKeyArguments: string[]
  unresolvedQuestions: string[]
  reasoning: string
}

export interface ModelSelection {
  provider: string
  model: string
}

export interface DebateRecord {
  id: string
  thesis: string
  createdAt: number
  finishedAt: number | null
  language: Language
  /** Per-phase settings; index 0 = phase 1. */
  phases: PhaseSettings[]
  selection: Record<Role, ModelSelection>
  turns: Turn[]
  judgeResult: JudgeResult | null
  surrenderedBy: Side | null
  status: 'completed' | 'aborted' | 'errored'
  errorMessage?: string
}
