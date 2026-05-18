import { Download, FileJson, FileText } from 'lucide-react'
import { useState } from 'react'
import { useDebateStore } from '../store/debateStore'
import { useSettingsStore } from '../store/settingsStore'
import type { DebateRecord } from '../types'
import { download, toJSON, toMarkdown } from '../lib/exporters'

export function ExportMenu() {
  const [open, setOpen] = useState(false)
  const debate = useDebateStore()
  const settings = useSettingsStore()

  if (debate.status !== 'completed' && debate.status !== 'aborted' && debate.turns.length === 0) {
    return null
  }

  const buildRecord = (): DebateRecord => ({
    id: 'debate-' + Date.now(),
    thesis: debate.thesis,
    createdAt: debate.turns[0]?.timestamp ?? Date.now(),
    finishedAt: Date.now(),
    language: settings.language,
    phases: debate.phases,
    selection: settings.selection,
    turns: debate.turns,
    judgeResult: debate.judgeResult,
    surrenderedBy: debate.surrenderedBy,
    status:
      debate.status === 'completed' || debate.status === 'aborted' || debate.status === 'errored'
        ? debate.status
        : 'completed',
    errorMessage: debate.error ?? undefined,
  })

  const filenameStem = debate.thesis.slice(0, 20).replace(/[^一-龥a-zA-Z0-9]+/g, '_') || 'debate'

  return (
    <div className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm hover:bg-slate-50"
      >
        <Download className="h-4 w-4" />
        导出
      </button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 w-44 rounded border border-slate-200 bg-white py-1 shadow-lg">
          <button
            type="button"
            onClick={() => {
              download(`${filenameStem}.json`, toJSON(buildRecord()), 'application/json')
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-slate-50"
          >
            <FileJson className="h-4 w-4" /> 导出 JSON
          </button>
          <button
            type="button"
            onClick={() => {
              download(`${filenameStem}.md`, toMarkdown(buildRecord()), 'text/markdown')
              setOpen(false)
            }}
            className="flex w-full items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-slate-50"
          >
            <FileText className="h-4 w-4" /> 导出 Markdown
          </button>
        </div>
      )}
    </div>
  )
}
