import { useState } from 'react'
import { Eye, EyeOff, KeyRound } from 'lucide-react'
import { useSettingsStore } from '../store/settingsStore'

interface KeyDef {
  id: 'anthropic' | 'openai' | 'google' | 'deepseek' | 'moonshot' | 'doubao' | 'qwen' | 'tavily'
  label: string
  url: string
}

const KEYS: KeyDef[] = [
  { id: 'anthropic', label: 'Anthropic Claude', url: 'https://console.anthropic.com/settings/keys' },
  { id: 'openai', label: 'OpenAI', url: 'https://platform.openai.com/api-keys' },
  { id: 'google', label: 'Google Gemini', url: 'https://aistudio.google.com/apikey' },
  { id: 'deepseek', label: 'DeepSeek', url: 'https://platform.deepseek.com/api_keys' },
  { id: 'moonshot', label: 'Moonshot Kimi', url: 'https://platform.moonshot.cn/console/api-keys' },
  { id: 'doubao', label: '字节豆包 (Doubao)', url: 'https://console.volcengine.com/ark' },
  { id: 'qwen', label: '阿里千问 (DashScope)', url: 'https://dashscope.console.aliyun.com/apiKey' },
  { id: 'tavily', label: 'Tavily 搜索（事实核查共用）', url: 'https://app.tavily.com/' },
]

export function ApiKeysDrawer() {
  const [open, setOpen] = useState(false)
  return (
    <div className="rounded-lg border border-slate-200 bg-white shadow-sm">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium text-slate-700 hover:bg-slate-50"
      >
        <span className="inline-flex items-center gap-2">
          <KeyRound className="h-4 w-4" />
          API Keys（仅存于本机浏览器 localStorage）
        </span>
        <span className="text-xs text-slate-500">{open ? '收起' : '展开'}</span>
      </button>
      {open && (
        <div className="grid gap-3 border-t border-slate-200 p-4 sm:grid-cols-2">
          {KEYS.map((k) => (
            <KeyInput key={k.id} def={k} />
          ))}
          <ProxyInput />
        </div>
      )}
    </div>
  )
}

function KeyInput({ def }: { def: KeyDef }) {
  const value = useSettingsStore((s) => s.apiKeys[def.id] ?? '')
  const setApiKey = useSettingsStore((s) => s.setApiKey)
  const [show, setShow] = useState(false)
  return (
    <div className="flex flex-col gap-1">
      <label className="flex items-center justify-between text-xs font-medium text-slate-600">
        <span>{def.label}</span>
        <a href={def.url} target="_blank" rel="noreferrer" className="text-[10px] text-sky-600 hover:underline">
          获取 key →
        </a>
      </label>
      <div className="relative">
        <input
          type={show ? 'text' : 'password'}
          value={value}
          onChange={(e) => setApiKey(def.id, e.target.value)}
          placeholder={`输入 ${def.label} API Key`}
          className="w-full rounded border border-slate-300 bg-white px-2 py-1.5 pr-9 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
          autoComplete="off"
        />
        <button
          type="button"
          onClick={() => setShow((v) => !v)}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
          aria-label={show ? '隐藏' : '显示'}
        >
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </div>
    </div>
  )
}

function ProxyInput() {
  const value = useSettingsStore((s) => s.proxyBaseUrl)
  const setProxyBaseUrl = useSettingsStore((s) => s.setProxyBaseUrl)
  return (
    <div className="flex flex-col gap-1 sm:col-span-2">
      <label className="text-xs font-medium text-slate-600">
        可选：CORS 代理 base URL（用于豆包 / 千问 等无法浏览器直连的服务）
      </label>
      <input
        type="text"
        value={value}
        onChange={(e) => setProxyBaseUrl(e.target.value)}
        placeholder="https://your-worker.example.workers.dev"
        className="rounded border border-slate-300 bg-white px-2 py-1.5 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
      />
    </div>
  )
}
