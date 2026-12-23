import { useRef, useState } from 'react'
import { FileText, Upload } from 'lucide-react'
import { Badge, Button } from '../../components/ui'
import { formatBytes } from './tone'
import type { FileMeta } from '../../store/document-store'

type UploadSlotProps = {
  role: string
  file: FileMeta | null
  isSample: boolean
  disabled: boolean
  busy: boolean
  error: string
  onSelect: (file: File) => void
}

const acceptedTypes = ['pdf', 'docx', 'doc', 'txt', 'md']
const maxUploadBytes = 30 * 1024 * 1024

export function UploadSlot({ role, file, isSample, disabled, busy, error, onSelect }: UploadSlotProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const message = localError ?? error
  const action = busy ? '解析中' : file && !isSample ? '替换' : '上传'

  const handleFiles = (files: FileList | null) => {
    const picked = files?.[0]
    if (!picked || disabled) return
    if (files.length > 1) {
      setLocalError('每次请选择一个文件')
      return
    }
    if (!acceptedTypes.includes(picked.name.split('.').at(-1)?.toLowerCase() ?? '')) {
      setLocalError('请选择 PDF、DOCX、DOC、TXT 或 Markdown 文件')
      return
    }
    if (picked.size > maxUploadBytes) {
      setLocalError('文件大小不能超过 30 MB')
      return
    }
    setLocalError(null)
    onSelect(picked)
  }

  return (
    <div
      aria-busy={busy}
      className={`grid content-start gap-1.5 px-4 py-3 ${dragging && !disabled ? 'bg-blue-2' : 'bg-white'}`}
      onDragOver={event => {
        event.preventDefault()
        event.dataTransfer.dropEffect = disabled ? 'none' : 'copy'
        if (!disabled && event.dataTransfer.types.includes('Files')) setDragging(true)
      }}
      onDragLeave={event => {
        if (!(event.relatedTarget instanceof Node) || !event.currentTarget.contains(event.relatedTarget)) setDragging(false)
      }}
      onDrop={event => {
        event.preventDefault()
        setDragging(false)
        handleFiles(event.dataTransfer.files)
      }}
    >
      <input
        ref={inputRef}
        type="file"
        hidden
        disabled={disabled}
        accept={acceptedTypes.map(extension => `.${extension}`).join(',')}
        onChange={event => {
          handleFiles(event.target.files)
          event.target.value = ''
        }}
      />
      <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
        <span className="grid size-9 place-items-center rounded-[var(--radius-control)] bg-slate-3 text-slate-11">
          <FileText size={17} strokeWidth={1.7} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 text-[13px] font-semibold">
            {role}
            {file && isSample ? <Badge>示例</Badge> : null}
          </div>
          {file ? (
            <>
              <p title={file.fileName} className="mt-0.5 truncate text-[12px] text-slate-11">{file.fileName}</p>
              <p className="mt-0.5 text-[12px] text-slate-11">{file.pageCount} 页 / {formatBytes(file.size)}</p>
            </>
          ) : (
            <p className="mt-0.5 text-[12px] text-slate-11">PDF、Word、TXT、Markdown</p>
          )}
        </div>
        <Button type="button" size="md" disabled={disabled} aria-label={`${action}${role}`} onClick={() => inputRef.current?.click()}>
          <Upload size={14} aria-hidden="true" />
          {action}
        </Button>
      </div>
      {message ? <p role="alert" className="text-[12px] text-red-11">{message}</p> : null}
    </div>
  )
}
