import { createOpenAICompatProvider } from './openaiCompat'

// Alibaba DashScope (通义千问百炼) — use the OpenAI-compat endpoint.
// Model IDs from official docs (Apr 2026 Qwen 3.6 release).
// Beijing endpoint: dashscope.aliyuncs.com/compatible-mode/v1
// International endpoints exist (-us, -intl) but Beijing is default.
export const qwenProvider = createOpenAICompatProvider({
  id: 'qwen',
  label: '阿里千问 (Qwen)',
  baseUrl: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
  supportsBrowser: 'no',
  browserNote: '浏览器直连通常被 CORS 拦截，建议配置代理',
  supportsNativeWebSearch: false,
  nativeWebSearchNote: 'DashScope 已将原生 web_search 改为 MCP 服务，暂未集成；请用 Tavily 后端',
  models: [
    { id: 'qwen3.6-max-preview', label: 'Qwen 3.6 Max (preview)' },
    { id: 'qwen3.6-plus', label: 'Qwen 3.6 Plus' },
    { id: 'qwen3.6-flash', label: 'Qwen 3.6 Flash' },
  ],
})
