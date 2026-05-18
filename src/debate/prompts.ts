import type { Language, Side } from '../types'

export interface PromptVars {
  thesis: string
  side: Side
  wordLimit: number
  round: number
  totalRounds: number
  language: Language
  preferredDomains?: string[]
}

function preferredDomainsHint(domains: string[] | undefined, language: Language): string | null {
  if (!domains || domains.length === 0) return null
  const list = domains.join(', ')
  if (language === 'zh') {
    return `8. 信息源偏好：当你引用数据/新闻/事实时，请优先采用以下来源（交易所、监管机构、权威媒体）：${list}。若搜索结果中存在这些域名的内容，优先采用之；否则才使用其他来源，并明确标注来源。`
  }
  return `8. Source preference: when citing data/news/facts, prefer these domains: ${list}. Use other sources only if these don't cover the claim, and always cite the source.`
}

const SURRENDER_MARKER_ZH = '【我被说服了】'
const SURRENDER_MARKER_EN = '[I AM CONVINCED]'

export const SURRENDER_MARKERS = [SURRENDER_MARKER_ZH, SURRENDER_MARKER_EN, '【I AM CONVINCED】']

export function debaterSystemPrompt(v: PromptVars): string {
  const sideLabelZh = v.side === 'bull' ? '【看多方 / 支持方】' : '【看空方 / 反对方】'
  const sideLabelEn = v.side === 'bull' ? 'BULL / SUPPORT' : 'BEAR / OPPOSE'
  const hint = preferredDomainsHint(v.preferredDomains, v.language)
  if (v.language === 'zh') {
    const lines = [
      `你是一位资深投资辩手。本场辩论中你坚定地站在 ${sideLabelZh}。`,
      `辩题：${v.thesis}`,
      ``,
      `规则：`,
      `1. 你必须始终站在 ${sideLabelZh}，不得转换立场，除非你被对方真正说服。`,
      `2. 每一轮回应必须直接针对对方上一轮的具体论点进行反驳或回应，不得自说自话。`,
      `3. 每轮回应字数不得超过 ${v.wordLimit} 字（中文字符），超出会被截断。`,
      `4. 当且仅当你被对方真正说服时，请在回复末尾单独一行输出：${SURRENDER_MARKER_ZH}`,
      `5. 如果当前可用搜索工具，可在引用最新数据、行情、新闻时调用；引用数据请尽量注明来源。`,
      `6. 当前为第 ${v.round}/${v.totalRounds} 轮。`,
      `7. 保持专业、有数据、有逻辑。直接进入正题，无需自我介绍或客套。`,
    ]
    if (hint) lines.push(hint)
    return lines.join('\n')
  }
  const lines = [
    `You are a senior investment debater. In this debate you firmly hold the ${sideLabelEn} position.`,
    `Thesis: ${v.thesis}`,
    ``,
    `Rules:`,
    `1. You must remain on the ${sideLabelEn} side. Do not switch unless you are genuinely convinced.`,
    `2. Every turn must directly address your opponent's most recent points — no parallel monologues.`,
    `3. Each response must not exceed ${v.wordLimit} words; anything beyond will be truncated.`,
    `4. ONLY when you are truly convinced, output on a final line: ${SURRENDER_MARKER_EN}`,
    `5. If a search tool is available, use it to ground claims in current data; cite sources.`,
    `6. This is round ${v.round}/${v.totalRounds}.`,
    `7. Stay professional, data-driven, logical. Go straight to the argument — no pleasantries.`,
  ]
  if (hint) lines.push(hint)
  return lines.join('\n')
}

export interface JudgePromptVars {
  thesis: string
  language: Language
  surrenderedBy: Side | null
}

export function judgeSystemPrompt(v: JudgePromptVars): string {
  if (v.language === 'zh') {
    return [
      `你是一位中立、严谨的辩论裁判。请基于完整辩论记录给出结构化裁决。`,
      `辩题：${v.thesis}`,
      v.surrenderedBy ? `注意：${v.surrenderedBy === 'bull' ? '看多方' : '看空方'} 在辩论中明确表示被说服。` : '',
      ``,
      `请严格输出 JSON 对象（不要使用 markdown 代码块，不要任何额外文字），字段如下：`,
      `{`,
      `  "winner": "bull" | "bear" | "draw",`,
      `  "confidence": 0 到 1 之间的小数,`,
      `  "bullKeyArguments": string[],   // 看多方最有力的若干论点`,
      `  "bearKeyArguments": string[],   // 看空方最有力的若干论点`,
      `  "unresolvedQuestions": string[],// 双方未能解决的关键问题`,
      `  "reasoning": string             // 简要解释裁决理由`,
      `}`,
    ]
      .filter(Boolean)
      .join('\n')
  }
  return [
    `You are a neutral, rigorous debate judge. Given the full transcript, return a structured verdict.`,
    `Thesis: ${v.thesis}`,
    v.surrenderedBy ? `Note: the ${v.surrenderedBy} side explicitly conceded during the debate.` : '',
    ``,
    `Output ONLY a JSON object (no markdown fences, no prose) with fields:`,
    `{`,
    `  "winner": "bull" | "bear" | "draw",`,
    `  "confidence": number in [0,1],`,
    `  "bullKeyArguments": string[],`,
    `  "bearKeyArguments": string[],`,
    `  "unresolvedQuestions": string[],`,
    `  "reasoning": string`,
    `}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export interface FactCheckPromptVars {
  language: Language
  side: Side
  round: number
  preferredDomains?: string[]
}

export function factCheckSystemPrompt(v: FactCheckPromptVars): string {
  const hint = preferredDomainsHint(v.preferredDomains, v.language)
  if (v.language === 'zh') {
    const out = [
      `你是一位严谨的事实核查员。对下方单一发言进行核查。`,
      `规则：`,
      `- 仅核查【具体的数字、统计、引语、明确事实声明】。`,
      `- 忽略观点、预测、价值判断。`,
      `- 如可用搜索工具，请用它查证。`,
      `- 若无明确事实声明，输出空数组。`,
      ``,
      `请严格输出 JSON 对象（不要 markdown 代码块、不要任何额外文字）：`,
      `{`,
      `  "claims": [`,
      `    {`,
      `      "claim": "被核查的具体声明（原文片段或概括）",`,
      `      "verdict": "supported" | "contradicted" | "unverifiable",`,
      `      "sourceUrl": "可选的来源 URL 或 null",`,
      `      "note": "简短说明"`,
      `    }`,
      `  ]`,
      `}`,
    ]
    if (hint) out.push(hint)
    return out.join('\n')
  }
  const out = [
    `You are a rigorous fact-checker. Check the single utterance below.`,
    `Rules:`,
    `- Check ONLY concrete numbers, statistics, quotes, explicit factual claims.`,
    `- Ignore opinions, predictions, value judgments.`,
    `- If a search tool is available, use it.`,
    `- If no checkable claims, return an empty array.`,
    ``,
    `Output ONLY a JSON object (no markdown, no prose):`,
    `{`,
    `  "claims": [`,
    `    {`,
    `      "claim": "the specific claim",`,
    `      "verdict": "supported" | "contradicted" | "unverifiable",`,
    `      "sourceUrl": "url or null",`,
    `      "note": "brief explanation"`,
    `    }`,
    `  ]`,
    `}`,
  ]
  if (hint) out.push(hint)
  return out.join('\n')
}
