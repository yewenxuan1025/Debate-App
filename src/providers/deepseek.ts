import { createOpenAICompatProvider } from './openaiCompat'

export const deepseekProvider = createOpenAICompatProvider({
  id: 'deepseek',
  label: 'DeepSeek',
  baseUrl: 'https://api.deepseek.com/v1',
  supportsBrowser: 'partial',
  browserNote: 'OpenAI 兼容；浏览器直连可能受 CORS 限制，建议测试',
  supportsNativeWebSearch: false,
  nativeWebSearchNote: 'DeepSeek API 暂无原生联网搜索，请用 Tavily 后端',
  models: [
    { id: 'deepseek-chat', label: 'DeepSeek Chat' },
    { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner' },
  ],
})
