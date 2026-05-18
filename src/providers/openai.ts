import { createOpenAICompatProvider } from './openaiCompat'

// OpenAI GPT-5 series (May 2026):
// - gpt-5.5 supports reasoning_effort: minimal | low | medium (default) | high | xhigh
//   "Instant" experience ≈ minimal; "Thinking" ≈ high
// - gpt-5.4 supports reasoning_effort: none (default) | low | medium | high | xhigh
//   "Thinking" ≈ high; "Thinking Effort" ≈ xhigh
//
// We expose 4 "virtual" model IDs in the picker and translate them to the
// real model id + reasoning_effort in the request body.
export const openaiProvider = createOpenAICompatProvider({
  id: 'openai',
  label: 'OpenAI ChatGPT',
  baseUrl: 'https://api.openai.com/v1',
  supportsBrowser: 'yes',
  supportsNativeWebSearch: true,
  nativeWebSearchNote: '仅 gpt-4o-search-preview / gpt-4o-mini-search-preview 支持原生搜索',
  models: [
    { id: 'gpt-5.5-instant', label: 'ChatGPT 5.5 Instant' },
    { id: 'gpt-5.5-thinking', label: 'ChatGPT 5.5 Thinking' },
    { id: 'gpt-5.4-thinking', label: 'ChatGPT 5.4 Thinking' },
    { id: 'gpt-5.4-thinking-effort', label: 'ChatGPT 5.4 Thinking (xhigh effort)' },
    { id: 'gpt-4o-search-preview', label: 'GPT-4o · 原生搜索', supportsNativeWebSearch: true },
    { id: 'gpt-4o-mini-search-preview', label: 'GPT-4o mini · 原生搜索', supportsNativeWebSearch: true },
  ],
  modelOverrides: {
    'gpt-5.5-instant': { realModel: 'gpt-5.5', bodyExtras: { reasoning_effort: 'minimal' } },
    'gpt-5.5-thinking': { realModel: 'gpt-5.5', bodyExtras: { reasoning_effort: 'high' } },
    'gpt-5.4-thinking': { realModel: 'gpt-5.4', bodyExtras: { reasoning_effort: 'high' } },
    'gpt-5.4-thinking-effort': { realModel: 'gpt-5.4', bodyExtras: { reasoning_effort: 'xhigh' } },
  },
  applyNativeWebSearch: (model, body) => {
    if (model.includes('search-preview')) {
      body.web_search_options = {}
    }
  },
})
