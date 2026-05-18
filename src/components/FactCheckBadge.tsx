import { useState } from 'react'
import { AlertTriangle, CheckCircle2, ChevronDown, ChevronUp, HelpCircle, Loader2 } from 'lucide-react'
import type { FactCheckResult } from '../types'

interface Props {
  result?: FactCheckResult
  status?: 'pending' | 'done' | 'error'
}

export function FactCheckBadge({ result, status }: Props) {
  const [open, setOpen] = useState(false)

  if (status === 'pending' || (!result && status !== 'error')) {
    return (
      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
        <Loader2 className="h-3 w-3 animate-spin" />
        事实核查中…
      </div>
    )
  }
  if (!result) return null

  if (result.error) {
    return (
      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs text-amber-700">
        <AlertTriangle className="h-3 w-3" />
        事实核查失败：{result.error.slice(0, 60)}
      </div>
    )
  }

  if (result.claims.length === 0) {
    return (
      <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-500">
        <CheckCircle2 className="h-3 w-3" />
        本轮无具体事实声明
      </div>
    )
  }

  const supported = result.claims.filter((c) => c.verdict === 'supported').length
  const contradicted = result.claims.filter((c) => c.verdict === 'contradicted').length
  const unverifiable = result.claims.filter((c) => c.verdict === 'unverifiable').length
  const hasIssue = contradicted > 0
  const cls = hasIssue
    ? 'bg-red-50 text-red-700 ring-1 ring-red-200'
    : unverifiable > 0
      ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
      : 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${cls}`}
      >
        <AlertTriangle className="h-3 w-3" />
        事实核查：{supported} 支持 / {contradicted} 反驳 / {unverifiable} 无法核实
        {open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
      </button>
      {open && (
        <ul className="mt-2 space-y-1.5 rounded-md bg-slate-50 p-3 text-xs text-slate-700">
          {result.claims.map((c, i) => (
            <li key={i} className="flex gap-2">
              <VerdictIcon verdict={c.verdict} />
              <div className="min-w-0 flex-1">
                <div className="font-medium text-slate-800">"{c.claim}"</div>
                <div className="text-slate-600">{c.note}</div>
                {c.sourceUrl && (
                  <a
                    href={c.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-600 hover:underline"
                  >
                    来源 ↗
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function VerdictIcon({ verdict }: { verdict: 'supported' | 'contradicted' | 'unverifiable' }) {
  if (verdict === 'supported') return <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
  if (verdict === 'contradicted') return <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-600" />
  return <HelpCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
}
