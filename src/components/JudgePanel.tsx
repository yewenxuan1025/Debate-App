import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'
import { Gavel } from 'lucide-react'
import type { JudgeResult, Side } from '../types'

interface Props {
  result: JudgeResult
  surrenderedBy: Side | null
}

export function JudgePanel({ result, surrenderedBy }: Props) {
  const winnerLabel =
    result.winner === 'bull' ? '看多方胜' : result.winner === 'bear' ? '看空方胜' : '平局 / 无共识'
  const winnerCls =
    result.winner === 'bull'
      ? 'bg-emerald-600 text-white'
      : result.winner === 'bear'
        ? 'bg-red-600 text-white'
        : 'bg-slate-600 text-white'

  return (
    <div className="rounded-lg border border-slate-300 bg-slate-50 p-5 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <Gavel className="h-5 w-5 text-slate-700" />
        <h3 className="text-base font-bold text-slate-900">裁判裁决</h3>
      </div>
      <div className="mb-3 flex items-center gap-2">
        <span className={`rounded px-3 py-1 text-sm font-semibold ${winnerCls}`}>{winnerLabel}</span>
        <span className="text-xs text-slate-600">置信度 {(result.confidence * 100).toFixed(0)}%</span>
        {surrenderedBy && (
          <span className="rounded bg-amber-100 px-2 py-0.5 text-xs text-amber-800">
            {surrenderedBy === 'bull' ? '看多方' : '看空方'} 投降
          </span>
        )}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <ArgList title="🟢 看多方核心论点" items={result.bullKeyArguments} accent="bull" />
        <ArgList title="🔴 看空方核心论点" items={result.bearKeyArguments} accent="bear" />
      </div>

      {result.unresolvedQuestions.length > 0 && (
        <div className="mt-3 rounded border border-slate-200 bg-white p-3">
          <div className="mb-1 text-xs font-semibold text-slate-700">未解决问题</div>
          <ul className="ml-4 list-disc text-sm text-slate-700">
            {result.unresolvedQuestions.map((q, i) => (
              <li key={i}>{q}</li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-3 rounded border border-slate-200 bg-white p-3">
        <div className="mb-1 text-xs font-semibold text-slate-700">裁决理由</div>
        <div className="markdown-body text-sm text-slate-800">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>{result.reasoning}</ReactMarkdown>
        </div>
      </div>
    </div>
  )
}

function ArgList({ title, items, accent }: { title: string; items: string[]; accent: 'bull' | 'bear' }) {
  const bg = accent === 'bull' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-200'
  return (
    <div className={`rounded border ${bg} p-3`}>
      <div className="mb-1 text-xs font-semibold text-slate-800">{title}</div>
      {items.length === 0 ? (
        <div className="text-xs text-slate-500">—</div>
      ) : (
        <ul className="ml-4 list-disc space-y-0.5 text-sm text-slate-800">
          {items.map((x, i) => (
            <li key={i}>{x}</li>
          ))}
        </ul>
      )}
    </div>
  )
}
