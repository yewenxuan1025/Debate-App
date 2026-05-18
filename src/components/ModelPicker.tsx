import { providers } from '../providers/registry'
import type { ModelSelection } from '../types'

interface Props {
  value: ModelSelection
  onChange: (v: ModelSelection) => void
  label: string
  accent?: 'bull' | 'bear' | 'neutral'
}

export function ModelPicker({ value, onChange, label, accent = 'neutral' }: Props) {
  const accentClass =
    accent === 'bull'
      ? 'text-emerald-700 dark:text-emerald-300'
      : accent === 'bear'
        ? 'text-red-700 dark:text-red-300'
        : 'text-slate-700 dark:text-slate-300'

  const currentProvider = providers.find((p) => p.id === value.provider) ?? providers[0]

  return (
    <div className="flex flex-col gap-1">
      <label className={`text-xs font-medium ${accentClass}`}>{label}</label>
      <div className="flex gap-2">
        <select
          className="rounded border border-slate-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
          value={value.provider}
          onChange={(e) => {
            const p = providers.find((x) => x.id === e.target.value)
            if (p) onChange({ provider: p.id, model: p.models[0].id })
          }}
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
        <select
          className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
          value={value.model}
          onChange={(e) => onChange({ provider: value.provider, model: e.target.value })}
        >
          {currentProvider.models.map((m) => (
            <option key={m.id} value={m.id}>
              {m.label}
            </option>
          ))}
        </select>
      </div>
      <CorsBadge support={currentProvider.supportsBrowser} note={currentProvider.browserNote} />
    </div>
  )
}

function CorsBadge({ support, note }: { support: 'yes' | 'opt-in' | 'partial' | 'no'; note?: string }) {
  const cls = {
    yes: 'bg-emerald-100 text-emerald-700',
    'opt-in': 'bg-sky-100 text-sky-700',
    partial: 'bg-amber-100 text-amber-700',
    no: 'bg-red-100 text-red-700',
  }[support]
  const label = {
    yes: '浏览器直连：支持',
    'opt-in': '浏览器直连：已自动启用',
    partial: '浏览器直连：可能受 CORS 限制',
    no: '浏览器直连：通常需代理',
  }[support]
  return (
    <span className={`mt-1 inline-block w-fit rounded px-2 py-0.5 text-[10px] font-medium ${cls}`} title={note}>
      {label}
    </span>
  )
}
