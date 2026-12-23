import { useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { FileText, Upload, X } from 'lucide-react'
import { Button } from '../../components/ui'
import { formatBytes } from './tone'
import type { FileMeta } from '../../store/document-store'

type UploadSlotProps = {
  role: string
  hint: string
  file: FileMeta | null
  isSample?: boolean
  busy: boolean
  error: string
  onSelect: (file: File) => void
  onClear: () => void
}

export const MAX_UPLOAD_BYTES = 30 * 1024 * 1024

/**
 * The upload slot doubles as the record of what was scored. Once a file is in
 * place it shows its own provenance so a reviewer never has to guess which
 * document produced the score on screen.
 */
export function UploadSlot({ role, hint, file, isSample = false, busy, error, onSelect, onClear }: UploadSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState('')

  const handleFiles = (files: FileList | null) => {
    const picked = files?.[0]
    if (!picked) return
    if (picked.size > MAX_UPLOAD_BYTES) {
      setLocalError(`文件超过 ${formatBytes(MAX_UPLOAD_BYTES)}，请拆分后再上传`)
      return
    }
    setLocalError('')
    onSelect(picked)
  }

  const message = localError || error

  return (
    <div
      className={[
        'relative flex min-h-[88px] flex-col justify-between rounded-[var(--radius-panel)] border-[0.5px] px-4 py-3 transition-colors duration-[250ms] ease-out',
        dragging
          ? 'border-blue-9 bg-blue-2'
          : message
            ? 'border-red-9/40 bg-red-2'
            : file
              ? 'border-slate-5 bg-white'
              : 'border-dashed border-slate-6 bg-slate-1 hover:border-slate-8 hover:bg-white',
      ].join(' ')}
      onDragOver={event => {
        event.preventDefault()
        setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={event => {
        event.preventDefault()
        setDragging(false)
        handleFiles(event.dataTransfer.files)
      }}
    >
      <input
        ref={inputRef}
        type="file"
        className="sr-only"
        accept=".pdf,.docx,.doc,.txt,.md"
        onChange={event => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />

      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <span className="label-caps">{role}</span>
          {file ? (
            <div className="mt-1 flex items-center gap-1.5">
              <FileText size={13} className="shrink-0 text-slate-9" strokeWidth={1.7} />
              <span className="truncate text-[13px] font-medium text-slate-12">{file.fileName}</span>
              {isSample ? (
                <span className="shrink-0 rounded-[3px] bg-slate-3 px-1 py-px text-[12px] text-slate-10">示例</span>
              ) : null}
            </div>
          ) : (
            <p className="mt-1 text-[13px] text-slate-11">{hint}</p>
          )}
        </div>

        {file ? (
          <button
            type="button"
            onClick={onClear}
            className="shrink-0 rounded-[3px] p-0.5 text-slate-9 transition-colors duration-[250ms] ease-out hover:bg-slate-3 hover:text-slate-12"
            aria-label={`移除${role}`}
          >
            <X size={13} strokeWidth={1.8} />
          </button>
        ) : null}
      </div>

      <div className="mt-1.5 flex items-center justify-between gap-3">
        {file ? (
          <span className="tnum text-[12px] text-slate-9">
            {file.pageCount} 页，{formatBytes(file.size)}，{file.charCount.toLocaleString('zh-CN')} 字
          </span>
        ) : (
          <span className="text-[12px] text-slate-9">支持 PDF、DOCX、DOC、TXT</span>
        )}

        <Button
          variant={file ? 'ghost' : 'secondary'}
          size="sm"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          <Upload size={12} strokeWidth={1.9} />
          {busy ? '解析中' : file ? '替换' : '选择文件'}
        </Button>
      </div>

      <AnimatePresence>
        {message ? (
          <motion.p
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
            className="overflow-hidden pt-1.5 text-[12px] text-red-11"
          >
            {message}
          </motion.p>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
