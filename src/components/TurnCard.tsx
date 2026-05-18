import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import type { Turn } from '../types'
import { FactCheckBadge } from './FactCheckBadge'
import { SearchBadge } from './SearchBadge'

interface Props {
  turn: Turn
}

export function TurnCard({ turn }: Props) {
  const isBull = turn.side === 'bull'
  const sideLabel = isBull ? '🟢 看多方' : '🔴 看空方'
  const accent = isBull
    ? 'border-emerald-200 bg-emerald-50/40'
    : 'border-red-200 bg-red-50/40'
  const badge = isBull
    ? 'bg-emerald-100 text-emerald-800'
    : 'bg-red-100 text-red-800'

  const provider = turn.modelUsed.split(':')[0]
  return (
    <div className={`relative rounded-lg border ${accent} p-4 shadow-sm`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${badge}`}>
          {sideLabel} · 第 {turn.round} 轮
        </span>
        {turn.phase > 1 && (
          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-semibold text-sky-700">
            阶段 {turn.phase}
          </span>
        )}
        <span className="text-[10px] text-slate-500">{turn.modelUsed}</span>
        <SearchBadge usage={turn.searchUsage} provider={provider} />
      </div>
      <div className="markdown-body text-sm leading-relaxed text-slate-800">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{turn.content}</ReactMarkdown>
      </div>
      <FactCheckBadge result={turn.factCheck} status={turn.factCheckStatus} />
    </div>
  )
}
