import { createOpenAICompatProvider } from './openaiCompat'

// ByteDance Volcengine Ark — OpenAI compatible endpoint.
//
// Model IDs verified from公开资料 (Feb 2026 release of Doubao Seed 2.0):
//   - doubao-seed-2-0-pro-260215    : flagship, deep reasoning + long-chain agent
//   - doubao-seed-2-0-lite-260215   : balanced cost/perf
//   - doubao-seed-2-0-mini-260215   : low-latency, 256k context
//   - glm-4-7-251222                : Zhipu GLM-4.7, hosted on Volcengine Ark
//   - doubao-lite-32k-character-250228 : role-play / character model
//
// Note: Volcengine has a native "Web Search 联网内容插件", but it is configured at the
// application layer (zero-code apps) rather than as a uniform JSON tool in chat completions.
// We don't expose native search for Doubao here — use Tavily backend instead.
export const doubaoProvider = createOpenAICompatProvider({
  id: 'doubao',
  label: '字节豆包 (Doubao)',
  baseUrl: 'https://ark.cn-beijing.volces.com/api/v3',
  supportsBrowser: 'no',
  browserNote: '浏览器直连通常被 CORS 拦截，建议配置代理',
  supportsNativeWebSearch: false,
  nativeWebSearchNote: '火山方舟的联网插件需在控制台为应用配置，暂不支持纯 API 调用',
  models: [
    { id: 'doubao-seed-2-0-pro-260215', label: 'Doubao Seed 2.0 Pro' },
    { id: 'doubao-seed-2-0-lite-260215', label: 'Doubao Seed 2.0 Lite' },
    { id: 'doubao-seed-2-0-mini-260215', label: 'Doubao Seed 2.0 Mini' },
    { id: 'glm-4-7-251222', label: 'GLM-4.7 (Volcengine)' },
    { id: 'doubao-lite-32k-character-250228', label: 'Doubao Character (角色扮演)' },
  ],
})
