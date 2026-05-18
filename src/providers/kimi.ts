import { createOpenAICompatProvider } from './openaiCompat'

export const kimiProvider = createOpenAICompatProvider({
  id: 'moonshot',
  label: 'Moonshot Kimi',
  baseUrl: 'https://api.moonshot.cn/v1',
  supportsBrowser: 'partial',
  browserNote: 'OpenAI 兼容；部分网络下可能 CORS 受限，需要时使用代理',
  supportsNativeWebSearch: false,
  nativeWebSearchNote: 'Kimi 的 $web_search 内置函数需要客户端回填，暂未集成；请用 Tavily 后端',
  models: [
    { id: 'moonshot-v1-8k', label: 'Kimi v1 8k' },
    { id: 'moonshot-v1-32k', label: 'Kimi v1 32k' },
    { id: 'moonshot-v1-128k', label: 'Kimi v1 128k' },
  ],
})
