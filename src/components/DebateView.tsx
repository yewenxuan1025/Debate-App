import { useEffect, useRef } from 'react'
import { useDebateStore } from '../store/debateStore'
import type { Turn } from '../types'
import { JudgePanel } from './JudgePanel'
import { TurnCard } from './TurnCard'

export function DebateView() {
  const turns = useDebateStore((s) => s.turns)
  const phases = useDebateStore((s) => s.phases)
  const judgeResult = useDebateStore((s) => s.judgeResult)
  const status = useDebateStore((s) => s.status)
  const thesis = useDebateStore((s) => s.thesis)
  const error = useDebateStore((s) => s.error)
  const surrenderedBy = useDebateStore((s) => s.surrenderedBy)

  const bottomRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [turns.length, judgeResult])

  if (status === 'idle') return null

  const groupedByPhase = turns.reduce<Map<number, Turn[]>>((acc, t) => {
    const arr = acc.get(t.phase) ?? []
    arr.push(t)
    acc.set(t.phase, arr)
    return acc
  }, new Map())

  const sortedPhases = Array.from(groupedByPhase.keys()).sort((a, b) => a - b)

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
        <span className="font-semibold">辩题：</span>
        {thesis}
      </div>

      {sortedPhases.map((phaseNum) => {
        const phaseConfig = phases.find((p) => p.phase === phaseNum)
        const phaseTurns = groupedByPhase.get(phaseNum) ?? []
        return (
          <div key={phaseNum} className="space-y-4">
            {phaseNum > 1 && (
              <div className="rounded-lg border-l-4 border-sky-500 bg-sky-50 px-4 py-3 text-sm">
                <div className="font-semibold text-sky-900">▼ 第 {phaseNum} 阶段（续辩）</div>
                {phaseConfig?.supplementalMaterial && (
                  <details className="mt-1 text-xs text-sky-800">
                    <summary className="cursor-pointer font-medium">查看本阶段补充资料</summary>
                    <pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap rounded bg-white p-2 text-xs text-slate-700">
                      {phaseConfig.supplementalMaterial}
                    </pre>
                  </details>
                )}
              </div>
            )}
            {phaseTurns.map((t) => (
              <TurnCard key={t.id} turn={t} />
            ))}
          </div>
        )
      })}

      {surrenderedBy && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
          <strong>{surrenderedBy === 'bull' ? '看多方' : '看空方'}</strong> 已明确表示被对方说服，辩论提前结束。
        </div>
      )}
      {error && (
        <div className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-800">
          出错：{error}
        </div>
      )}
      {judgeResult && <JudgePanel result={judgeResult} surrenderedBy={surrenderedBy} />}
      <div ref={bottomRef} />
    </div>
  )
}
