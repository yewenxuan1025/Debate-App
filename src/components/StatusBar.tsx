import { Square, Loader2 } from 'lucide-react'
import { useDebateStore } from '../store/debateStore'

const ACTOR_LABEL: Record<string, string> = {
  bull: '🟢 看多方撰写中…',
  bear: '🔴 看空方撰写中…',
  judge: '🧑‍⚖️ 裁判总结中…',
  factChecker: '🔍 事实核查中…',
}

export function StatusBar() {
  const status = useDebateStore((s) => s.status)
  const actor = useDebateStore((s) => s.currentActor)
  const round = useDebateStore((s) => s.currentRound)
  const abort = useDebateStore((s) => s.abort)

  if (status !== 'running') return null

  return (
    <div className="sticky bottom-0 z-10 flex items-center justify-between border-t border-slate-200 bg-white/90 px-4 py-3 shadow-lg backdrop-blur">
      <div className="flex items-center gap-2 text-sm text-slate-700">
        <Loader2 className="h-4 w-4 animate-spin" />
        <span>第 {round || '?'} 轮 · {actor ? ACTOR_LABEL[actor] : '运行中'}</span>
      </div>
      <button
        type="button"
        onClick={abort}
        className="inline-flex items-center gap-1.5 rounded bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
      >
        <Square className="h-3 w-3" />
        中止
      </button>
    </div>
  )
}
