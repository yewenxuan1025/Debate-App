import type { DebateRecord } from '../types'

export function toJSON(record: DebateRecord): string {
  return JSON.stringify(record, null, 2)
}

export function toMarkdown(record: DebateRecord): string {
  const lines: string[] = []
  lines.push(`# AI 投资辩论：${record.thesis}`)
  lines.push('')
  lines.push(`- 创建时间：${new Date(record.createdAt).toLocaleString()}`)
  lines.push(`- 语言：${record.language}`)
  lines.push(`- 阶段数：${record.phases.length}`)
  for (const p of record.phases) {
    lines.push(`  - 阶段 ${p.phase}：${p.rounds} 轮 / 每轮 ${p.wordLimit} 字${p.supplementalMaterial ? '（含补充资料）' : ''}`)
  }
  lines.push(`- 看多方模型：\`${record.selection.bull.provider}:${record.selection.bull.model}\``)
  lines.push(`- 看空方模型：\`${record.selection.bear.provider}:${record.selection.bear.model}\``)
  lines.push(`- 裁判模型：\`${record.selection.judge.provider}:${record.selection.judge.model}\``)
  lines.push(`- 事实核查模型：\`${record.selection.factChecker.provider}:${record.selection.factChecker.model}\``)
  if (record.surrenderedBy) {
    lines.push(`- **${record.surrenderedBy === 'bull' ? '看多方' : '看空方'}在辩论中投降**`)
  }
  lines.push('')
  lines.push('---')
  lines.push('')

  let currentPhase = 0
  let currentRound = 0
  for (const t of record.turns) {
    if (t.phase !== currentPhase) {
      currentPhase = t.phase
      currentRound = 0
      lines.push(`# 阶段 ${t.phase}${t.phase > 1 ? '（续辩）' : ''}`)
      lines.push('')
      const phaseConfig = record.phases.find((p) => p.phase === t.phase)
      if (phaseConfig?.supplementalMaterial) {
        lines.push(`> **本阶段补充资料：**`)
        lines.push('>')
        for (const ln of phaseConfig.supplementalMaterial.split('\n')) {
          lines.push(`> ${ln}`)
        }
        lines.push('')
      }
    }
    if (t.round !== currentRound) {
      currentRound = t.round
      lines.push(`## 第 ${currentRound} 轮`)
      lines.push('')
    }
    const role = t.side === 'bull' ? '🟢 看多方' : '🔴 看空方'
    lines.push(`### ${role} （${t.modelUsed}）`)
    lines.push('')
    lines.push(t.content)
    lines.push('')
    if (t.factCheck && t.factCheck.claims.length > 0) {
      lines.push(`> **事实核查：**`)
      for (const c of t.factCheck.claims) {
        const verdict =
          c.verdict === 'supported' ? '✅ 支持' : c.verdict === 'contradicted' ? '❌ 反驳' : '❔ 无法核实'
        const src = c.sourceUrl ? ` — [来源](${c.sourceUrl})` : ''
        lines.push(`> - ${verdict}：${c.claim} — ${c.note}${src}`)
      }
      lines.push('')
    }
  }

  if (record.judgeResult) {
    lines.push('---')
    lines.push('')
    lines.push('## 🧑‍⚖️ 裁判裁决')
    lines.push('')
    const winnerLabel =
      record.judgeResult.winner === 'bull'
        ? '看多方胜'
        : record.judgeResult.winner === 'bear'
          ? '看空方胜'
          : '平局'
    lines.push(`**结论：${winnerLabel}**（置信度 ${(record.judgeResult.confidence * 100).toFixed(0)}%）`)
    lines.push('')
    if (record.judgeResult.bullKeyArguments.length > 0) {
      lines.push('**看多方核心论点：**')
      record.judgeResult.bullKeyArguments.forEach((a) => lines.push(`- ${a}`))
      lines.push('')
    }
    if (record.judgeResult.bearKeyArguments.length > 0) {
      lines.push('**看空方核心论点：**')
      record.judgeResult.bearKeyArguments.forEach((a) => lines.push(`- ${a}`))
      lines.push('')
    }
    if (record.judgeResult.unresolvedQuestions.length > 0) {
      lines.push('**未解决问题：**')
      record.judgeResult.unresolvedQuestions.forEach((a) => lines.push(`- ${a}`))
      lines.push('')
    }
    lines.push('**裁决理由：**')
    lines.push('')
    lines.push(record.judgeResult.reasoning)
    lines.push('')
  }
  return lines.join('\n')
}

export function download(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
