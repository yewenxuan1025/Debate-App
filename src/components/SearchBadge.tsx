import { AlertTriangle, ChevronDown, ChevronUp, Globe, Search, SearchX } from 'lucide-react'
import { useState } from 'react'
import type { SearchUsage } from '../types'

interface Props {
  usage?: SearchUsage
  provider: string
}

export function SearchBadge({ usage, provider }: Props) {
  const [open, setOpen] = useState(false)
  if (!usage) return null

  if (usage.backend === 'off') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500" title="本轮未启用联网搜索">
        <SearchX className="h-3 w-3" />
        无搜索
      </span>
    )
  }

  if (usage.backend === 'native') {
    return (
      <span
        className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] text-emerald-700 ring-1 ring-emerald-200"
        title={`使用 ${provider} 原生搜索（服务器侧执行，查询不在浏览器可见）`}
      >
        <Globe className="h-3 w-3" />
        原生搜索（{provider}）
      </span>
    )
  }

  // tavily
  const count = usage.queries?.length ?? 0
  const cls = usage.error
    ? 'bg-red-50 text-red-700 ring-red-200'
    : count > 0
      ? 'bg-sky-50 text-sky-700 ring-sky-200'
      : 'bg-amber-50 text-amber-700 ring-amber-200'

  return (
    <span className="inline-flex items-center gap-1">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] ring-1 ${cls}`}
        title="点击查看具体查询"
      >
        {usage.error ? <AlertTriangle className="h-3 w-3" /> : <Search className="h-3 w-3" />}
        Tavily × {count}
        {usage.error && '（失败）'}
        {(count > 0 || usage.error) && (open ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />)}
      </button>
      {open && (
        <div className="absolute z-10 mt-6 max-w-md rounded border border-slate-200 bg-white p-2 text-[10px] shadow-lg">
          {usage.error && (
            <div className="mb-1 text-red-700">错误：{usage.error}</div>
          )}
          {count === 0 && !usage.error && (
            <div className="text-slate-500">
              模型未触发搜索（它判断已有知识够用）。如果希望强制使用，可在 system prompt 中加更明确的引用要求，或换更倾向搜索的模型。
            </div>
          )}
          {count > 0 && (
            <ol className="list-decimal pl-4 text-slate-700">
              {usage.queries!.map((q, i) => (
                <li key={i} className="break-all">{q}</li>
              ))}
            </ol>
          )}
        </div>
      )}
    </span>
  )
}
