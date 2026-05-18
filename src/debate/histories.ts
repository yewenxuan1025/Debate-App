import type { Language, PhaseSettings, Side, Turn } from '../types'
import type { Message } from '../providers/types'

/**
 * Build the message history visible to ONE side.
 *
 * Critical: each agent sees its own turns as `assistant` and the opponent's
 * turns as `user`. The two histories are MIRRORED — never share one.
 * Fact-check results and the judge's output are NEVER injected here.
 *
 * Multi-phase support: when turns span multiple phases (e.g. continuation
 * debates), we inject a "phase transition" user message before the first
 * turn of each new phase. The transition message includes any supplemental
 * material provided by the user for that phase.
 */
export function buildHistory(
  side: Side,
  thesis: string,
  turns: Turn[],
  language: Language,
  phases: PhaseSettings[],
): Message[] {
  const msgs: Message[] = []
  msgs.push({
    role: 'user',
    content: kickoff(side, thesis, language),
  })

  let lastPhase = 1
  for (const t of turns) {
    if (t.phase > lastPhase) {
      // Insert phase transition message before the first turn of this new phase.
      const phaseConfig = phases.find((p) => p.phase === t.phase)
      msgs.push({
        role: 'user',
        content: phaseTransitionPrompt(side, t.phase, phaseConfig?.supplementalMaterial, language),
      })
      lastPhase = t.phase
    }
    if (t.side === side) {
      msgs.push({ role: 'assistant', content: t.content })
    } else {
      msgs.push({ role: 'user', content: opponentFrame(side, t.content, language) })
    }
  }

  // If we're about to generate the first turn of a phase that has no turns yet,
  // append the transition prompt now.
  const maxKnownPhase = phases.reduce((m, p) => Math.max(m, p.phase), 1)
  if (maxKnownPhase > lastPhase) {
    for (let p = lastPhase + 1; p <= maxKnownPhase; p++) {
      const phaseConfig = phases.find((x) => x.phase === p)
      msgs.push({
        role: 'user',
        content: phaseTransitionPrompt(side, p, phaseConfig?.supplementalMaterial, language),
      })
    }
  }

  return msgs
}

function kickoff(side: Side, thesis: string, language: Language): string {
  if (language === 'zh') {
    const role = side === 'bull' ? '看多方（支持方）' : '看空方（反对方）'
    return `辩题：${thesis}\n\n请作为 ${role} 发表你的第 1 轮观点。`
  }
  const role = side === 'bull' ? 'BULL (support)' : 'BEAR (oppose)'
  return `Thesis: ${thesis}\n\nPlease deliver your round 1 argument as ${role}.`
}

function phaseTransitionPrompt(
  side: Side,
  phase: number,
  supplementalMaterial: string | undefined,
  language: Language,
): string {
  const sideLabelZh = side === 'bull' ? '看多方' : '看空方'
  const sideLabelEn = side === 'bull' ? 'BULL' : 'BEAR'
  if (language === 'zh') {
    if (supplementalMaterial && supplementalMaterial.trim()) {
      return [
        `辩论已进入第 ${phase} 阶段（续辩）。`,
        `用户补充了以下事实资料，请你**首先基于这些新资料更新自己的立场或论据**（承认对的、修正错的、补充缺失的），然后作为 ${sideLabelZh} 继续辩论。`,
        ``,
        `——— 补充事实资料开始 ———`,
        supplementalMaterial.trim(),
        `——— 补充事实资料结束 ———`,
        ``,
        `请直接发表本阶段第 1 轮观点。`,
      ].join('\n')
    }
    return `辩论已进入第 ${phase} 阶段（续辩）。请作为 ${sideLabelZh}，在前几阶段的基础上继续深化论证，发表本阶段第 1 轮观点。`
  }
  if (supplementalMaterial && supplementalMaterial.trim()) {
    return [
      `Phase ${phase} (continuation) begins.`,
      `The user provided the following supplemental factual material. First update your position or arguments based on this new material (concede valid points, correct errors, add missing facts), then continue as ${sideLabelEn}.`,
      ``,
      `--- Supplemental material starts ---`,
      supplementalMaterial.trim(),
      `--- Supplemental material ends ---`,
      ``,
      `Please deliver phase ${phase} round 1 now.`,
    ].join('\n')
  }
  return `Phase ${phase} (continuation) begins. As ${sideLabelEn}, deepen your arguments. Please deliver round 1 of this phase.`
}

function opponentFrame(_self: Side, opponentText: string, language: Language): string {
  const opponentLabelZh = _self === 'bull' ? '对方（看空方）' : '对方（看多方）'
  const opponentLabelEn = _self === 'bull' ? 'Opponent (BEAR)' : 'Opponent (BULL)'
  if (language === 'zh') {
    return `${opponentLabelZh}的发言：\n\n${opponentText}\n\n请针对其论点进行回应。`
  }
  return `${opponentLabelEn} said:\n\n${opponentText}\n\nPlease address their points.`
}

export function buildBullHistory(thesis: string, turns: Turn[], language: Language, phases: PhaseSettings[]): Message[] {
  return buildHistory('bull', thesis, turns, language, phases)
}

export function buildBearHistory(thesis: string, turns: Turn[], language: Language, phases: PhaseSettings[]): Message[] {
  return buildHistory('bear', thesis, turns, language, phases)
}
