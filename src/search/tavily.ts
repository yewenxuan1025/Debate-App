import type { ToolSpec } from '../providers/types'

const TAVILY_URL = 'https://api.tavily.com/search'

export interface TavilyResult {
  title: string
  url: string
  content: string
  score?: number
}

export interface TavilyResponse {
  results: TavilyResult[]
  answer?: string
}

export async function tavilySearch(
  query: string,
  apiKey: string,
  opts: { maxResults?: number; signal?: AbortSignal; includeDomains?: string[] } = {},
): Promise<TavilyResponse> {
  if (!apiKey) throw new Error('Tavily API key is missing')
  const body: Record<string, unknown> = {
    api_key: apiKey,
    query,
    max_results: opts.maxResults ?? 5,
    search_depth: 'basic',
    include_answer: true,
  }
  if (opts.includeDomains && opts.includeDomains.length > 0) {
    body.include_domains = opts.includeDomains
  }
  const res = await fetch(TAVILY_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: opts.signal,
  })
  if (!res.ok) {
    const t = await res.text()
    throw new Error(`Tavily ${res.status}: ${t}`)
  }
  const data = (await res.json()) as TavilyResponse
  return {
    results: (data.results ?? []).map((r) => ({
      title: r.title,
      url: r.url,
      content: r.content,
      score: r.score,
    })),
    answer: data.answer,
  }
}

export const TAVILY_TOOL_SPEC: ToolSpec = {
  name: 'tavily_search',
  description:
    '搜索互联网获取最新事实、数据、新闻、市场行情。Search the web for up-to-date facts, data, news, market quotes.',
  parameters: {
    type: 'object',
    properties: {
      query: {
        type: 'string',
        description: '搜索关键词 / search query',
      },
    },
    required: ['query'],
  },
}
