import { create } from 'zustand'
import type { JudgeResult, PhaseSettings, Role, Side, Turn } from '../types'

export type DebateStatus = 'idle' | 'running' | 'completed' | 'aborted' | 'errored'

export interface DebateState {
  status: DebateStatus
  thesis: string
  turns: Turn[]
  /** Per-phase config (index 0 = phase 1). Grows when user continues debate. */
  phases: PhaseSettings[]
  currentPhase: number
  currentRound: number
  currentActor: Role | null
  judgeResult: JudgeResult | null
  surrenderedBy: Side | null
  error: string | null
  abortController: AbortController | null
  // actions
  reset: () => void
  start: (thesis: string, initialPhase: PhaseSettings, abortController: AbortController) => void
  beginPhase: (phase: PhaseSettings, abortController: AbortController) => void
  setStatus: (status: DebateStatus, extra?: { error?: string }) => void
  setCurrentActor: (actor: Role | null, round: number) => void
  setCurrentPhase: (phase: number) => void
  appendTurn: (turn: Turn) => void
  attachFactCheck: (turnId: string, result: Turn['factCheck']) => void
  markFactCheckPending: (turnId: string) => void
  setJudgeResult: (r: JudgeResult) => void
  setSurrenderedBy: (s: Side) => void
  abort: () => void
}

const INITIAL_RUNTIME = {
  status: 'idle' as DebateStatus,
  thesis: '',
  turns: [] as Turn[],
  phases: [] as PhaseSettings[],
  currentPhase: 0,
  currentRound: 0,
  currentActor: null as Role | null,
  judgeResult: null as JudgeResult | null,
  surrenderedBy: null as Side | null,
  error: null as string | null,
  abortController: null as AbortController | null,
}

export const useDebateStore = create<DebateState>((set, get) => ({
  ...INITIAL_RUNTIME,
  reset: () => set({ ...INITIAL_RUNTIME }),
  start: (thesis, initialPhase, abortController) =>
    set({
      ...INITIAL_RUNTIME,
      status: 'running',
      thesis,
      phases: [initialPhase],
      currentPhase: initialPhase.phase,
      abortController,
    }),
  beginPhase: (phase, abortController) =>
    set((s) => ({
      status: 'running',
      phases: [...s.phases, phase],
      currentPhase: phase.phase,
      currentRound: 0,
      currentActor: null,
      surrenderedBy: null, // a new phase can re-open the debate
      judgeResult: null,
      error: null,
      abortController,
    })),
  setStatus: (status, extra) =>
    set((s) => ({
      status,
      error: extra?.error ?? s.error,
      abortController: status === 'running' ? s.abortController : null,
    })),
  setCurrentActor: (actor, round) =>
    set({ currentActor: actor, currentRound: round || 0 }),
  setCurrentPhase: (phase) => set({ currentPhase: phase }),
  appendTurn: (turn) => set((s) => ({ turns: [...s.turns, turn], currentRound: turn.round, currentPhase: turn.phase })),
  attachFactCheck: (turnId, result) =>
    set((s) => ({
      turns: s.turns.map((t) =>
        t.id === turnId
          ? { ...t, factCheck: result, factCheckStatus: result?.error ? 'error' : 'done' }
          : t,
      ),
    })),
  markFactCheckPending: (turnId) =>
    set((s) => ({
      turns: s.turns.map((t) => (t.id === turnId ? { ...t, factCheckStatus: 'pending' } : t)),
    })),
  setJudgeResult: (r) => set({ judgeResult: r }),
  setSurrenderedBy: (sBy) => set({ surrenderedBy: sBy }),
  abort: () => {
    const ac = get().abortController
    if (ac) ac.abort()
  },
}))
