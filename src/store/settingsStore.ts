import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Language, ModelSelection, Role } from '../types'

function dedupeDomains(arr: string[]): string[] {
  const seen = new Set<string>()
  const out: string[] = []
  for (const raw of arr) {
    const d = raw.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '')
    if (!d) continue
    if (seen.has(d)) continue
    seen.add(d)
    out.push(d)
  }
  return out
}

export type WebSearchBackend = 'auto' | 'tavily' | 'native' | 'off'

/** Preset domain bundles for quick-fill in the UI. */
export const DOMAIN_PRESETS: Record<string, { label: string; domains: string[] }> = {
  exchanges: {
    label: '交易所',
    domains: [
      'nyse.com',
      'nasdaq.com',
      'cboe.com',
      'hkex.com.hk',
      'sse.com.cn',
      'szse.cn',
      'cme.com',
      'cmegroup.com',
      'ice.com',
      'lme.com',
    ],
  },
  authoritativeNews: {
    label: '权威财经新闻',
    domains: [
      'reuters.com',
      'bloomberg.com',
      'wsj.com',
      'ft.com',
      'cnbc.com',
      'economist.com',
      'nytimes.com',
    ],
  },
  chineseFinance: {
    label: '中国财经媒体',
    domains: [
      'xinhuanet.com',
      'people.com.cn',
      'caixin.com',
      'cls.cn',
      'eastmoney.com',
      'sina.com.cn',
      'wallstreetcn.com',
      'yicai.com',
    ],
  },
  officialData: {
    label: '官方统计/监管',
    domains: [
      'sec.gov',
      'federalreserve.gov',
      'bls.gov',
      'imf.org',
      'worldbank.org',
      'opec.org',
      'iea.org',
      'eia.gov',
      'csrc.gov.cn',
      'pbc.gov.cn',
      'stats.gov.cn',
    ],
  },
}

export interface ApiKeys {
  anthropic?: string
  openai?: string
  google?: string
  deepseek?: string
  moonshot?: string
  doubao?: string
  qwen?: string
  tavily?: string
}

export interface SettingsState {
  apiKeys: ApiKeys
  proxyBaseUrl: string
  selection: Record<Role, ModelSelection>
  rounds: number
  wordLimit: number
  language: Language
  enableFactCheck: boolean
  webSearchBackend: WebSearchBackend
  preferredDomains: string[]
  setApiKey: (id: keyof ApiKeys, v: string) => void
  setProxyBaseUrl: (v: string) => void
  setSelection: (role: Role, sel: ModelSelection) => void
  setRounds: (n: number) => void
  setWordLimit: (n: number) => void
  setLanguage: (l: Language) => void
  setEnableFactCheck: (b: boolean) => void
  setWebSearchBackend: (b: WebSearchBackend) => void
  setPreferredDomains: (domains: string[]) => void
  addPreferredDomains: (domains: string[]) => void
}

const DEFAULT_SELECTION: Record<Role, ModelSelection> = {
  bull: { provider: 'anthropic', model: 'claude-sonnet-4-6' },
  bear: { provider: 'openai', model: 'gpt-5.5-thinking' },
  judge: { provider: 'google', model: 'gemini-2.0-flash' },
  factChecker: { provider: 'anthropic', model: 'claude-haiku-4-5-20251001' },
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      apiKeys: {},
      proxyBaseUrl: '',
      selection: DEFAULT_SELECTION,
      rounds: 4,
      wordLimit: 400,
      language: 'zh',
      enableFactCheck: true,
      webSearchBackend: 'auto',
      preferredDomains: [],
      setApiKey: (id, v) =>
        set((s) => ({ apiKeys: { ...s.apiKeys, [id]: v } })),
      setProxyBaseUrl: (v) => set({ proxyBaseUrl: v }),
      setSelection: (role, sel) =>
        set((s) => ({ selection: { ...s.selection, [role]: sel } })),
      setRounds: (n) => set({ rounds: Math.max(1, Math.min(10, n)) }),
      setWordLimit: (n) => set({ wordLimit: Math.max(100, Math.min(1500, n)) }),
      setLanguage: (l) => set({ language: l }),
      setEnableFactCheck: (b) => set({ enableFactCheck: b }),
      setWebSearchBackend: (b) => set({ webSearchBackend: b }),
      setPreferredDomains: (domains) => set({ preferredDomains: dedupeDomains(domains) }),
      addPreferredDomains: (domains) =>
        set((s) => ({ preferredDomains: dedupeDomains([...s.preferredDomains, ...domains]) })),
    }),
    {
      name: 'debate.settings.v3',
    },
  ),
)
