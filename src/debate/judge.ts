import type { JudgeResult, Language, Side, Turn } from '../types'
import type { ChatProvider } from '../providers/types'
import { judgeSystemPrompt } from './prompts'

export interface JudgeArgs {
  provider: ChatProvider
  model: string
  apiKey: string
  proxyBaseUrl?: string
  thesis: string
  language: Language
  turns: Turn[]
  surrenderedBy: Side | null
  signal?: AbortSignal
}

export async function runJudge(args: JudgeArgs): Promise<JudgeResult> {
  const system = judgeSystemPrompt({
    thesis: args.thesis,
    language: args.language,
    surrenderedBy: args.surrenderedBy,
  })
  const transcript = formatTranscript(args.turns, args.language)
  const userContent =
    args.language === 'zh'
      ? `以下是完整辩论记录：\n\n${transcript}\n\n请输出 JSON 裁决。`
      : `Full transcript:\n\n${transcript}\n\nReturn the JSON verdict.`

  const resp = await args.provider.chat(
    {
      model: args.model,
      system,
      messages: [{ role: 'user', content: userContent }],
      maxTokens: 2000,
      temperature: 0.2,
    },
    args.apiKey,
    args.signal,
    args.proxyBaseUrl,
  )
  const parsed = parseJudge(resp.content)
  if (parsed) return parsed
  return {
    winner: args.surrenderedBy ? (args.surrenderedBy === 'bull' ? 'bear' : 'bull') : 'draw',
    confidence: 0.4,
    bullKeyArguments: [],
    bearKeyArguments: [],
    unresolvedQuestions: [],
    reasoning: '裁判返回的不是有效 JSON，已使用回退裁决。原文：\n' + resp.content.slice(0, 500),
  }
}

function formatTranscript(turns: Turn[], language: Language): string {
  return turns
    .map((t) => {
      const role =
        language === 'zh'
          ? t.side === 'bull'
            ? '看多方'
            : '看空方'
          : t.side.toUpperCase()
      return `[第${t.round}轮 · ${role}]\n${t.content}`
    })
    .join('\n\n---\n\n')
}

function parseJudge(text: string): JudgeResult | null {
  if (!text) return null
  const cleaned = text
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim()
  const candidates: string[] = [cleaned]
  const start = cleaned.indexOf('{')
  const end = cleaned.lastIndexOf('}')
  if (start >= 0 && end > start) candidates.push(cleaned.slice(start, end + 1))
  for (const c of candidates) {
    try {
      const parsed = JSON.parse(c) as Record<string, unknown>
      return {
        winner:
          parsed.winner === 'bull' || parsed.winner === 'bear' || parsed.winner === 'draw'
            ? parsed.winner
            : 'draw',
        confidence: typeof parsed.confidence === 'number' ? parsed.confidence : 0.5,
        bullKeyArguments: Array.isArray(parsed.bullKeyArguments)
          ? (parsed.bullKeyArguments as unknown[]).map(String)
          : [],
        bearKeyArguments: Array.isArray(parsed.bearKeyArguments)
          ? (parsed.bearKeyArguments as unknown[]).map(String)
          : [],
        unresolvedQuestions: Array.isArray(parsed.unresolvedQuestions)
          ? (parsed.unresolvedQuestions as unknown[]).map(String)
          : [],
        reasoning: String(parsed.reasoning ?? ''),
      }
    } catch {
      // try next
    }
  }
  return null
}
