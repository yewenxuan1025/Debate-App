import { AlertCircle, Play, X } from 'lucide-react'
import { useState } from 'react'
import { ApiKeysDrawer } from './ApiKeysDrawer'
import { ModelPicker } from './ModelPicker'
import { DOMAIN_PRESETS, useSettingsStore } from '../store/settingsStore'
import { providerById } from '../providers/registry'
import type { Role } from '../types'

interface Props {
  onStart: (thesis: string) => void
  disabled?: boolean
}

const SAMPLE_THESES = [
  '未来一个月原油价格会上涨，因为美伊无法很快达成协议，所以应该做多原油',
  '在 AI 算力需求持续增长背景下，未来 6 个月英伟达股价仍将跑赢标普 500',
  '人民币兑美元在未来 3 个月将贬值至 7.5 以上',
  '黄金价格已见顶，未来 1 个月将回调超过 5%',
]

export function SetupPanel({ onStart, disabled }: Props) {
  const settings = useSettingsStore()
  const [thesis, setThesis] = useState('')

  const canStart = !!thesis.trim() && !disabled

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <label className="mb-2 block text-sm font-semibold text-slate-800">投资论点（辩题）</label>
        <textarea
          value={thesis}
          onChange={(e) => setThesis(e.target.value)}
          placeholder="例如：未来 1 个月原油价格会上涨，因为美伊无法很快达成协议，所以应该做多原油"
          rows={3}
          className="w-full resize-y rounded border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
        />
        <div className="mt-2 flex flex-wrap gap-2">
          {SAMPLE_THESES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setThesis(t)}
              className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-600 hover:bg-slate-200"
            >
              {t.slice(0, 20)}…
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-2">
        <ModelPicker
          label="🟢 看多方（支持方）"
          accent="bull"
          value={settings.selection.bull}
          onChange={(v) => settings.setSelection('bull', v)}
        />
        <ModelPicker
          label="🔴 看空方（反对方）"
          accent="bear"
          value={settings.selection.bear}
          onChange={(v) => settings.setSelection('bear', v)}
        />
        <ModelPicker
          label="🧑‍⚖️ 裁判（中立总结）"
          value={settings.selection.judge}
          onChange={(v) => settings.setSelection('judge', v)}
        />
        <ModelPicker
          label="🔍 事实核查"
          value={settings.selection.factChecker}
          onChange={(v) => settings.setSelection('factChecker', v)}
        />
      </div>

      <div className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm sm:grid-cols-4">
        <Slider
          label={`轮数：${settings.rounds}`}
          min={1}
          max={10}
          value={settings.rounds}
          onChange={settings.setRounds}
        />
        <Slider
          label={`每轮字数：${settings.wordLimit}`}
          min={150}
          max={1200}
          step={50}
          value={settings.wordLimit}
          onChange={settings.setWordLimit}
        />
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-slate-600">语言</label>
          <select
            className="rounded border border-slate-300 bg-white px-2 py-1.5 text-sm"
            value={settings.language}
            onChange={(e) => settings.setLanguage(e.target.value as 'zh' | 'en')}
          >
            <option value="zh">中文</option>
            <option value="en">English</option>
          </select>
        </div>
        <div className="flex flex-col gap-2 text-xs text-slate-600">
          <label className="inline-flex items-center gap-2">
            <input
              type="checkbox"
              checked={settings.enableFactCheck}
              onChange={(e) => settings.setEnableFactCheck(e.target.checked)}
            />
            启用事实核查
          </label>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-600">联网搜索后端</span>
            <select
              className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
              value={settings.webSearchBackend}
              onChange={(e) => settings.setWebSearchBackend(e.target.value as 'auto' | 'tavily' | 'native' | 'off')}
            >
              <option value="auto">自动（有原生用原生，否则用 Tavily）</option>
              <option value="tavily">Tavily（统一后端，需 Tavily key）</option>
              <option value="native">原生（各模型自带的官方搜索）</option>
              <option value="off">关闭（只用模型已有知识）</option>
            </select>
          </div>
        </div>
      </div>

      {(settings.webSearchBackend === 'native' || settings.webSearchBackend === 'auto') && <NativeSupportHint />}

      {settings.webSearchBackend !== 'off' && <PreferredDomainsSection />}

      <ApiKeysDrawer />

      <button
        type="button"
        disabled={!canStart}
        onClick={() => onStart(thesis.trim())}
        className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Play className="h-4 w-4" />
        开始辩论
      </button>
    </div>
  )
}

function PreferredDomainsSection() {
  const domains = useSettingsStore((s) => s.preferredDomains)
  const setDomains = useSettingsStore((s) => s.setPreferredDomains)
  const addDomains = useSettingsStore((s) => s.addPreferredDomains)
  const [input, setInput] = useState('')

  const commit = () => {
    const parts = input
      .split(/[\s,，;；\n]+/)
      .map((s) => s.trim())
      .filter(Boolean)
    if (parts.length === 0) return
    addDomains(parts)
    setInput('')
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2 flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-800">优先信息源（可选）</h3>
        <span className="text-[10px] text-slate-500">{domains.length} 个域名</span>
      </div>
      <p className="mb-2 text-xs text-slate-600">
        引用数据时优先采用这些来源（交易所、监管机构、权威媒体）。会同时通过
        Tavily 的 <code>include_domains</code> 与 Anthropic 原生 <code>allowed_domains</code> 生效；
        其余 provider 通过 system prompt 偏好提示。
      </p>

      <div className="mb-2 flex flex-wrap gap-1.5">
        {Object.entries(DOMAIN_PRESETS).map(([key, preset]) => (
          <button
            key={key}
            type="button"
            onClick={() => addDomains(preset.domains)}
            className="rounded-full bg-slate-100 px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-200"
          >
            + {preset.label}（{preset.domains.length}）
          </button>
        ))}
        {domains.length > 0 && (
          <button
            type="button"
            onClick={() => setDomains([])}
            className="rounded-full bg-red-50 px-2.5 py-1 text-xs text-red-700 hover:bg-red-100"
          >
            清空
          </button>
        )}
      </div>

      <div className="mb-2 flex flex-wrap gap-1.5">
        {domains.map((d) => (
          <span
            key={d}
            className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs text-sky-800 ring-1 ring-sky-200"
          >
            {d}
            <button
              type="button"
              onClick={() => setDomains(domains.filter((x) => x !== d))}
              className="text-sky-500 hover:text-red-600"
              aria-label="移除"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
        {domains.length === 0 && <span className="text-xs text-slate-400">尚未添加 — 留空则不限制来源</span>}
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              commit()
            }
          }}
          placeholder="bloomberg.com, reuters.com（回车或点击添加）"
          className="flex-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
        />
        <button
          type="button"
          onClick={commit}
          className="rounded bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          添加
        </button>
      </div>
    </div>
  )
}

function NativeSupportHint() {
  const selection = useSettingsStore((s) => s.selection)
  const backend = useSettingsStore((s) => s.webSearchBackend)
  const tavilyKey = useSettingsStore((s) => s.apiKeys.tavily)
  const roles: Array<{ role: Role; label: string }> = [
    { role: 'bull', label: '看多方' },
    { role: 'bear', label: '看空方' },
    { role: 'judge', label: '裁判' },
    { role: 'factChecker', label: '事实核查' },
  ]
  const rows = roles.map(({ role, label }) => {
    const sel = selection[role]
    const p = providerById[sel.provider]
    const m = p?.models.find((x) => x.id === sel.model)
    const providerSupports = p?.supportsNativeWebSearch ?? false
    const modelSupports = m?.supportsNativeWebSearch ?? providerSupports
    return { role, label, providerLabel: p?.label ?? sel.provider, modelLabel: m?.label ?? sel.model, supports: providerSupports && modelSupports, note: p?.nativeWebSearchNote }
  })
  const anyMissing = rows.some((r) => !r.supports)
  if (!anyMissing) return null
  const isAuto = backend === 'auto'
  const hasTavily = !!tavilyKey
  return (
    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
      <div className="mb-1 flex items-center gap-1 font-semibold">
        <AlertCircle className="h-3.5 w-3.5" />
        {isAuto
          ? hasTavily
            ? '部分 agent 无原生搜索，将自动回退到 Tavily'
            : '部分 agent 无原生搜索；未配 Tavily key，将回退到"无搜索"'
          : '部分 agent 的模型不支持原生搜索，将回退到"无搜索"模式'}
      </div>
      <ul className="ml-4 list-disc space-y-0.5">
        {rows.map((r) => (
          <li key={r.role}>
            <span className="font-medium">{r.label}</span>（{r.modelLabel}）：
            {r.supports ? (
              <span className="text-emerald-700">原生搜索</span>
            ) : isAuto && hasTavily ? (
              <span className="text-sky-700">回退到 Tavily</span>
            ) : (
              <span className="text-amber-800">无搜索{r.note ? ` — ${r.note}` : ''}</span>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  step?: number
  value: number
  onChange: (n: number) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-slate-600">{label}</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step ?? 1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-slate-700"
      />
    </div>
  )
}
