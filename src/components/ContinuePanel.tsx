import { FilePlus2, Play, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'

interface Props {
  /** The phase number that will be created if user clicks start. */
  nextPhase: number
  defaultRounds?: number
  defaultWordLimit?: number
  disabled?: boolean
  onStart: (input: { rounds: number; wordLimit: number; supplementalMaterial: string }) => void
}

const MAX_MATERIAL_BYTES = 200 * 1024 // 200 KB cap on per-phase supplemental text

export function ContinuePanel({ nextPhase, defaultRounds = 3, defaultWordLimit = 400, disabled, onStart }: Props) {
  const [rounds, setRounds] = useState(defaultRounds)
  const [wordLimit, setWordLimit] = useState(defaultWordLimit)
  const [material, setMaterial] = useState('')
  const [files, setFiles] = useState<{ name: string; content: string }[]>([])
  const [warning, setWarning] = useState<string | null>(null)
  const fileInput = useRef<HTMLInputElement>(null)

  const combinedMaterial = [
    material.trim(),
    ...files.map((f) => `[文件：${f.name}]\n${f.content.trim()}`),
  ]
    .filter(Boolean)
    .join('\n\n---\n\n')

  const handleFiles = async (selected: FileList | null) => {
    if (!selected) return
    setWarning(null)
    const next = [...files]
    for (const f of Array.from(selected)) {
      if (f.size > MAX_MATERIAL_BYTES) {
        setWarning(`文件 ${f.name} 超过 200KB，已跳过。请只上传纯文本/Markdown，长文请截取关键部分。`)
        continue
      }
      const txt = await readAsText(f)
      next.push({ name: f.name, content: txt })
    }
    setFiles(next)
    if (fileInput.current) fileInput.current.value = ''
  }

  return (
    <div className="rounded-lg border border-sky-200 bg-sky-50 p-4 shadow-sm">
      <div className="mb-3 flex items-center gap-2">
        <FilePlus2 className="h-5 w-5 text-sky-700" />
        <h3 className="text-base font-bold text-slate-900">续辩 · 第 {nextPhase} 阶段</h3>
      </div>
      <p className="mb-3 text-xs text-slate-700">
        在前一阶段的基础上继续辩论。双方会保留各自的立场记忆和论证链路。
        如果你提供补充事实资料，下一阶段两方将<strong>先基于这些资料更新立场</strong>再继续。
      </p>

      <div className="mb-3 grid gap-3 sm:grid-cols-2">
        <Slider label={`本阶段轮数：${rounds}`} min={1} max={10} value={rounds} onChange={setRounds} />
        <Slider
          label={`本阶段每轮字数：${wordLimit}`}
          min={150}
          max={1200}
          step={50}
          value={wordLimit}
          onChange={setWordLimit}
        />
      </div>

      <label className="mb-1 block text-xs font-medium text-slate-700">
        补充事实资料（可选，可粘贴或上传 .txt / .md 文件）
      </label>
      <textarea
        value={material}
        onChange={(e) => setMaterial(e.target.value)}
        placeholder="例如：粘贴最新的财报数字、新闻引文、市场数据点……"
        rows={4}
        className="w-full resize-y rounded border border-slate-300 bg-white px-3 py-2 text-sm shadow-sm focus:border-slate-500 focus:outline-none"
      />

      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
        >
          <Upload className="h-3.5 w-3.5" />
          上传文件
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".txt,.md,.csv,.json,text/*"
          multiple
          className="hidden"
          onChange={(e) => handleFiles(e.target.files)}
        />
        {files.map((f, i) => (
          <span
            key={`${f.name}-${i}`}
            className="inline-flex items-center gap-1 rounded-full bg-white px-2 py-0.5 text-xs text-slate-700 ring-1 ring-slate-200"
          >
            {f.name}
            <button
              type="button"
              onClick={() => setFiles(files.filter((_, j) => j !== i))}
              className="text-slate-400 hover:text-red-600"
              aria-label="移除"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>

      {warning && <p className="mt-2 text-xs text-amber-700">{warning}</p>}

      {combinedMaterial && (
        <p className="mt-2 text-xs text-slate-500">
          已附加资料 {combinedMaterial.length} 字符
        </p>
      )}

      <button
        type="button"
        disabled={disabled}
        onClick={() =>
          onStart({
            rounds,
            wordLimit,
            supplementalMaterial: combinedMaterial,
          })
        }
        className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-sky-800 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Play className="h-4 w-4" />
        开始第 {nextPhase} 阶段辩论
      </button>
    </div>
  )
}

function Slider({
  label,
  min,
  max,
  step,
  value,
  onChange,
}: {
  label: string
  min: number
  max: number
  step?: number
  value: number
  onChange: (n: number) => void
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-xs font-medium text-slate-700">{label}</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step ?? 1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="accent-sky-700"
      />
    </div>
  )
}

function readAsText(f: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const r = new FileReader()
    r.onload = () => resolve(typeof r.result === 'string' ? r.result : '')
    r.onerror = () => reject(r.error)
    r.readAsText(f)
  })
}
