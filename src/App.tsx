import { useMemo } from 'react'
import { Scale } from 'lucide-react'
import { BottomActionBar } from './components/BottomActionBar'
import { ContinuePanel } from './components/ContinuePanel'
import { DebateView } from './components/DebateView'
import { SetupPanel } from './components/SetupPanel'
import { StatusBar } from './components/StatusBar'
import { runDebate } from './debate/engine'
import { useDebateStore } from './store/debateStore'
import { useSettingsStore } from './store/settingsStore'
import { useHistoryStore } from './store/historyStore'
import type { DebateRecord, PhaseSettings } from './types'

function App() {
  const debate = useDebateStore()
  const settings = useSettingsStore()
  const addHistory = useHistoryStore((s) => s.add)

  const validateKeys = (): string | null => {
    const used = new Set(Object.values(settings.selection).map((s) => s.provider))
    const missing: string[] = []
    for (const p of used) {
      const map = settings.apiKeys as Record<string, string | undefined>
      if (!map[p]) missing.push(p)
    }
    if (settings.webSearchBackend === 'tavily' && !settings.apiKeys.tavily) {
      missing.push('tavily（Tavily 搜索）')
    }
    // For 'auto' mode, only warn if NO provider in the selection supports
    // native search AND no tavily key is set — otherwise auto will pick whichever works.
    if (settings.webSearchBackend === 'auto' && !settings.apiKeys.tavily) {
      // Best-effort: don't block — engine.resolveBackend will fall back to 'off'
      // for providers that don't support native. User will see this in the transcript.
    }
    return missing.length > 0
      ? `缺少 API key：${missing.join(', ')}。请展开 “API Keys” 抽屉填入。`
      : null
  }

  const runEngine = async (
    thesis: string,
    phases: PhaseSettings[],
    priorTurns: ReturnType<typeof useDebateStore.getState>['turns'],
    ac: AbortController,
  ) => {
    await runDebate(
      {
        thesis,
        language: settings.language,
        enableFactCheck: settings.enableFactCheck,
        webSearchBackend: settings.webSearchBackend,
        preferredDomains: settings.preferredDomains,
        selection: settings.selection,
        apiKeys: settings.apiKeys as Record<string, string | undefined>,
        tavilyKey: settings.apiKeys.tavily,
        proxyBaseUrl: settings.proxyBaseUrl?.trim() || undefined,
        phases,
        priorTurns,
      },
      {
        onStatus: (status, extra) => debate.setStatus(status, extra),
        onCurrentActor: (actor, round) => debate.setCurrentActor(actor, round),
        onTurnComplete: (turn) => debate.appendTurn(turn),
        onFactCheckPending: (turnId) => debate.markFactCheckPending(turnId),
        onFactCheckComplete: (turnId, result) => debate.attachFactCheck(turnId, result),
        onJudgeComplete: (r) => debate.setJudgeResult(r),
        onSurrender: (by) => debate.setSurrenderedBy(by),
      },
      ac.signal,
    )
  }

  const snapshotToHistory = () => {
    const final = useDebateStore.getState()
    if (final.status !== 'completed' || final.turns.length === 0) return
    const record: DebateRecord = {
      id: 'debate-' + Date.now(),
      thesis: final.thesis,
      createdAt: final.turns[0]?.timestamp ?? Date.now(),
      finishedAt: Date.now(),
      language: settings.language,
      phases: final.phases,
      selection: settings.selection,
      turns: final.turns,
      judgeResult: final.judgeResult,
      surrenderedBy: final.surrenderedBy,
      status: 'completed',
    }
    addHistory(record)
  }

  const handleStart = async (thesis: string) => {
    const ac = new AbortController()
    const initialPhase: PhaseSettings = {
      phase: 1,
      rounds: settings.rounds,
      wordLimit: settings.wordLimit,
    }
    debate.start(thesis, initialPhase, ac)

    const err = validateKeys()
    if (err) {
      debate.setStatus('errored', { error: err })
      return
    }

    await runEngine(thesis, [initialPhase], [], ac)
    snapshotToHistory()
  }

  const handleContinue = async (input: {
    rounds: number
    wordLimit: number
    supplementalMaterial: string
  }) => {
    const err = validateKeys()
    if (err) {
      debate.setStatus('errored', { error: err })
      return
    }
    const ac = new AbortController()
    const current = useDebateStore.getState()
    const nextPhase: PhaseSettings = {
      phase: (current.phases[current.phases.length - 1]?.phase ?? 1) + 1,
      rounds: input.rounds,
      wordLimit: input.wordLimit,
      supplementalMaterial: input.supplementalMaterial.trim() || undefined,
    }
    debate.beginPhase(nextPhase, ac)
    const allPhases = [...current.phases, nextPhase]
    await runEngine(current.thesis, allPhases, current.turns, ac)
    snapshotToHistory()
  }

  const inDebate = useMemo(
    () => debate.status === 'running' || debate.turns.length > 0,
    [debate.status, debate.turns.length],
  )

  const canContinue = debate.status === 'completed' && debate.turns.length > 0
  const nextPhase = (debate.phases[debate.phases.length - 1]?.phase ?? 1) + 1

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <Scale className="h-5 w-5 text-slate-700" />
            <h1 className="text-base font-bold text-slate-900">AI 投资辩论</h1>
            <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] text-slate-500">
              Bull vs Bear · Fact-Check · Judge
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 pb-24">
        {!inDebate && <SetupPanel onStart={handleStart} disabled={debate.status === 'running'} />}
        <DebateView />
        {canContinue && (
          <ContinuePanel
            nextPhase={nextPhase}
            defaultRounds={3}
            defaultWordLimit={settings.wordLimit}
            disabled={debate.status === 'running'}
            onStart={handleContinue}
          />
        )}
        <BottomActionBar />
      </main>

      <StatusBar />
    </div>
  )
}

export default App
