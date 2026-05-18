import { SURRENDER_MARKERS } from './prompts'

export function detectSurrender(text: string): boolean {
  if (!text) return false
  const upper = text.toUpperCase()
  for (const m of SURRENDER_MARKERS) {
    if (text.includes(m)) return true
    if (upper.includes(m.toUpperCase())) return true
  }
  return false
}
