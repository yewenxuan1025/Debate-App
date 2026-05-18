import { RotateCcw } from 'lucide-react'
import { useDebateStore } from '../store/debateStore'
import { ExportMenu } from './ExportMenu'

/**
 * Bottom action bar shown after a debate concludes (status === completed/aborted).
 * Holds Export + 新一场辩论 (reset).
 */
export function BottomActionBar() {
  const status = useDebateStore((s) => s.status)
  const turns = useDebateStore((s) => s.turns)
  const reset = useDebateStore((s) => s.reset)

  if (status === 'running' || turns.length === 0) return null

  return (
    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-white/60 px-4 py-4 rounded-lg shadow-sm">
      <span className="mr-auto text-xs text-slate-500">
        辩论结束。可导出记录，或开始一场全新的辩论。
      </span>
      <ExportMenu />
      <button
        type="button"
        onClick={reset}
        className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
      >
        <RotateCcw className="h-4 w-4" />
        新一场辩论
      </button>
    </div>
  )
}
