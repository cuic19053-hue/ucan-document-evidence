import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import { ArrowLeft, ChevronRight, Download, Maximize2, RotateCcw } from 'lucide-react'
import { apiDownload, apiGet, apiPost, apiUpload, formatApiError } from '../../api'
import { Badge, Button } from '../../components/ui'
import { useMediaQuery } from '../../hooks/use-media-query'
import { useDocumentStore, type Dimension, type FilesMeta, type FilterKey, type Issue, type RunSummary } from '../../store/document-store'
import { EvidenceDialog, EvidenceStage } from './EvidenceStage'
import { ReviewDesk } from './ReviewDesk'
import { RiskQueue } from './RiskQueue'
import { ScoreOverview } from './ScoreOverview'
import { severityTone } from './tone'
import { UploadSlot } from './UploadSlot'

type RunPayload = {
  overall: number
  recommendation: string
  dimensions: Dimension[]
  summary: RunSummary
  files: FilesMeta
  issues: Issue[]
  handledIds: string[]
  resolutionLog: Record<string, string>
}

type FileKind = 'tender' | 'response'
type Operation = FileKind | 'reset' | 'scan' | 'save' | 'reopen' | 'report'

const runUrl = '/api/document-qa/runs/run-04'
const severityRank = { 高风险: 0, 中风险: 1, 低风险: 2 }
const fileLabels = { tender: '招标文件', response: '投标响应文件' }

export function DocumentWorkbench() {
  const store = useDocumentStore()
  const { issues, dimensions, overall, recommendation, summary, files, selectedId, filter, query, dimension, status, error, toast } = store
  const [operation, setOperation] = useState<Operation | null>(null)
  const [uploadError, setUploadError] = useState<{ kind: FileKind; message: string } | null>(null)
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [expanded, setExpanded] = useState(false)
  const [compactDetail, setCompactDetail] = useState(false)
  const busyRef = useRef(false)
  const toastTimer = useRef<number | null>(null)
  const queueRef = useRef<HTMLDivElement>(null)
  const detailRef = useRef<HTMLElement>(null)
  const compact = useMediaQuery('(max-width: 899px)')
  const reducedMotion = useReducedMotion()

  useEffect(() => {
    let active = true
    const { setRun, setStatus } = useDocumentStore.getState()
    setStatus('loading')
    apiGet<RunPayload>(runUrl).then(payload => {
      if (!active) return
      setRun(payload)
      setStatus('ready')
    }).catch(failure => {
      if (active) setStatus('error', formatApiError(failure, '载入质检结果失败'))
    })
    return () => {
      active = false
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
      useDocumentStore.getState().setToast('')
    }
  }, [])

  const notify = (message: string) => {
    store.setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => store.setToast(''), 3000)
  }

  const runOperation = async (kind: Operation, action: () => Promise<void>, onError = notify) => {
    if (busyRef.current) return
    busyRef.current = true
    setOperation(kind)
    try {
      await action()
    } catch (failure) {
      onError(formatApiError(failure, '操作失败，请重试'))
    } finally {
      busyRef.current = false
      setOperation(null)
    }
  }

  const normalized = query.trim().toLowerCase()
  const scoped = issues.filter(issue =>
    (!dimension || issue.dimension === dimension) &&
    (!normalized || [issue.id, issue.title, issue.kind, issue.clause, issue.dimensionLabel, issue.owner]
      .some(value => value.toLowerCase().includes(normalized))),
  )
  const counts: Record<FilterKey, number> = {
    全部: scoped.length,
    高风险: scoped.filter(issue => issue.severity === '高风险').length,
    待处理: scoped.filter(issue => !issue.handled).length,
    已处理: scoped.filter(issue => issue.handled).length,
  }
  const filtered = scoped.filter(issue => {
    if (filter === '高风险') return issue.severity === filter
    if (filter === '待处理') return !issue.handled
    if (filter === '已处理') return issue.handled
    return true
  }).sort((left, right) =>
    Number(left.handled) - Number(right.handled) || severityRank[left.severity] - severityRank[right.severity] || left.number.localeCompare(right.number),
  )
  const selectedIssue = filtered.find(issue => issue.id === selectedId) ?? filtered[0]
  const currentNote = selectedIssue ? (drafts[selectedIssue.id] ?? selectedIssue.resolution) : ''
  const showCompactDetail = compact && compactDetail && Boolean(selectedIssue)
  const busy = status !== 'ready' || operation !== null
  const openCount = issues.filter(issue => !issue.handled).length
  const hasRecords = issues.some(issue => issue.handled || issue.resolution) || Object.keys(drafts).length > 0

  const focusDetail = () => {
    window.requestAnimationFrame(() => {
      detailRef.current?.focus({ preventScroll: true })
      detailRef.current?.scrollIntoView({ block: 'start' })
    })
  }

  const select = (id: string) => {
    store.setSelected(id)
    if (compact) {
      setCompactDetail(true)
      focusDetail()
    }
  }

  const backToQueue = () => {
    setCompactDetail(false)
    window.requestAnimationFrame(() => {
      queueRef.current?.scrollIntoView({ block: 'start' })
      queueRef.current?.querySelector<HTMLElement>('[aria-current="true"]')?.focus({ preventScroll: true })
    })
  }

  const selectDimension = (key: string | null) => {
    store.setDimension(key)
    setCompactDetail(false)
    if (compact) {
      window.requestAnimationFrame(() => {
        queueRef.current?.scrollIntoView({ block: 'start' })
        queueRef.current?.querySelector<HTMLElement>('#risk-title')?.focus({ preventScroll: true })
      })
    }
  }

  const selectNext = () => {
    const index = filtered.findIndex(issue => issue.id === selectedIssue?.id)
    if (filtered.length > 1) store.setSelected(filtered[(index + 1) % filtered.length].id)
  }

  const clearFilters = () => {
    store.setFilter('全部')
    store.setDimension(null)
    store.setQuery('')
    setCompactDetail(false)
  }

  const rerun = () => runOperation('scan', async () => {
    store.setRun(await apiPost<RunPayload>(`${runUrl}/scan`))
    store.setStatus('ready')
    notify('质检结果已更新')
  }, message => {
    if (store.status === 'error') store.setStatus('error', message)
    else notify(message)
  })

  const replaceFile = (kind: FileKind, file: File) => {
    if (hasRecords && !window.confirm('上传新文件会重新质检，并清除当前处理记录和草稿。继续上传？')) return
    void runOperation(kind, async () => {
      setUploadError(null)
      store.setRun(await apiUpload<RunPayload>(`${runUrl}/upload`, file, { kind }))
      setDrafts({})
      clearFilters()
      notify(`${fileLabels[kind]}已上传，评分已更新`)
    }, message => setUploadError({ kind, message }))
  }

  const resetFiles = () => {
    if (!window.confirm('恢复示例文件会清除当前上传的文件、处理记录和草稿。继续恢复？')) return
    void runOperation('reset', async () => {
      store.setRun(await apiPost<RunPayload>(`${runUrl}/reset`))
      setUploadError(null)
      setDrafts({})
      clearFilters()
      notify('已恢复示例文件')
    })
  }

  const saveResolution = (issue: Issue, note: string) => runOperation('save', async () => {
    const payload = await apiPost<{ issue: Issue; handledIds: string[] }>(
      `/api/document-qa/issues/${encodeURIComponent(issue.id)}/resolution`, { note },
    )
    store.applyIssue(payload.issue, payload.handledIds)
    setDrafts(current => {
      const next = { ...current }
      delete next[issue.id]
      return next
    })
    notify('已保存处理记录')
  })

  const reopen = (issue: Issue) => runOperation('reopen', async () => {
    const payload = await apiPost<{ issue: Issue; handledIds: string[] }>(
      `/api/document-qa/issues/${encodeURIComponent(issue.id)}/status`, { handled: false },
    )
    store.applyIssue(payload.issue, payload.handledIds)
    notify('已恢复待处理')
  })

  const exportReport = () => runOperation('report', async () => {
    const report = await apiPost<{ downloadUrl: string; fileName: string }>(`${runUrl}/report`)
    const { blob } = await apiDownload(report.downloadUrl)
    const url = URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = report.fileName
    document.body.append(anchor)
    anchor.click()
    anchor.remove()
    window.setTimeout(() => URL.revokeObjectURL(url), 8000)
    notify('质检报告已下载')
  })

  const queue = (
    <div ref={queueRef} className="scroll-mt-16 overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 bg-white">
      <RiskQueue
        issues={filtered}
        counts={counts}
        selectedId={selectedIssue?.id ?? null}
        filter={filter}
        query={query}
        emptyLabel={summary?.rules ? '本次质检未发现风险' : '本次质检无适用条款'}
        dimensionLabel={dimensions.find(item => item.key === dimension)?.label}
        onSelect={select}
        onFilter={store.setFilter}
        onQuery={store.setQuery}
        onClearDimension={() => store.setDimension(null)}
        onClear={clearFilters}
      />
    </div>
  )

  const detail = selectedIssue ? (
    <article ref={detailRef} tabIndex={-1} aria-labelledby="issue-title" className="min-w-0 scroll-mt-16 overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 bg-white">
      <header className="border-b-[0.5px] border-slate-6 px-4 py-3 sm:px-5">
        {compact ? (
          <Button type="button" variant="ghost" size="sm" onClick={backToQueue} className="-ml-2 mb-2">
            <ArrowLeft size={14} aria-hidden="true" /> 返回风险台账
          </Button>
        ) : null}
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-slate-11">
              <span>{selectedIssue.clause}</span>
              <span>{selectedIssue.dimensionLabel}</span>
              <Badge tone={severityTone[selectedIssue.severity]}>{selectedIssue.severity}</Badge>
            </div>
            <h2 id="issue-title" className="mt-1.5 text-[15px] font-semibold">{selectedIssue.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button type="button" size="sm" onClick={() => setExpanded(true)}>
              <Maximize2 size={13} aria-hidden="true" /> 放大对照
            </Button>
            <Button type="button" size="sm" variant="ghost" disabled={filtered.length < 2} onClick={selectNext}>
              下一条 <ChevronRight size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>
      <EvidenceStage issue={selectedIssue} />
      <ReviewDesk
        issue={selectedIssue}
        note={currentNote}
        busy={busy}
        saving={operation === 'save'}
        reopening={operation === 'reopen'}
        onChange={note => setDrafts(current => {
          const next = { ...current }
          if (note === selectedIssue.resolution) delete next[selectedIssue.id]
          else next[selectedIssue.id] = note
          return next
        })}
        onSave={() => void saveResolution(selectedIssue, currentNote.trim())}
        onReopen={() => void reopen(selectedIssue)}
      />
    </article>
  ) : (
    <div className="rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 bg-white p-5 text-[13px] text-slate-11">
      当前无风险证据可查看
    </div>
  )

  return (
    <div className="mx-auto flex w-full max-w-[1440px] flex-col gap-3 px-4 pt-5 pb-8 sm:px-6 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-3 pb-1">
        <div>
          <p className="text-[12px] font-medium text-slate-11">UCAN 赛题 29</p>
          <h1 className="mt-0.5 text-[32px] leading-tight font-semibold tracking-tight">标书质检工作台</h1>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {files.sample === false ? (
            <Button type="button" variant="ghost" disabled={busy} onClick={resetFiles}>
              {operation === 'reset' ? '恢复中' : '恢复示例'}
            </Button>
          ) : null}
          <Button type="button" variant="ghost" disabled={operation !== null || status === 'loading'} onClick={() => void rerun()}>
            <RotateCcw size={14} aria-hidden="true" />
            {operation === 'scan' ? '质检中' : '重新质检'}
          </Button>
          <Button type="button" variant="primary" disabled={busy || !summary?.rules} onClick={() => void exportReport()}>
            <Download size={14} aria-hidden="true" /> {operation === 'report' ? '生成报告中' : '导出 PDF'}
          </Button>
        </div>
      </header>

      {status === 'error' ? <p role="alert" className="rounded-[var(--radius-control)] bg-red-2 px-3 py-2 text-[13px] text-red-11">{error}</p> : null}
      <section aria-label="待质检文件" className="grid overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 sm:grid-cols-2">
        {(['tender', 'response'] as const).map(kind => (
          <div key={kind} className="min-w-0 border-slate-6 last:border-t-[0.5px] sm:last:border-t-0 sm:last:border-l-[0.5px]">
            <UploadSlot
              role={fileLabels[kind]}
              file={files[kind]}
              isSample={files[kind]?.sample ?? Boolean(files.sample)}
              disabled={busy}
              busy={operation === kind}
              error={uploadError?.kind === kind ? uploadError.message : ''}
              onSelect={file => replaceFile(kind, file)}
            />
          </div>
        ))}
      </section>

      {summary ? (
        <>
          <ScoreOverview
            overall={overall}
            recommendation={recommendation}
            dimensions={dimensions}
            summary={summary}
            openCount={openCount}
            activeDimension={dimension}
            onSelectDimension={selectDimension}
          />
          {compact ? (
            showCompactDetail ? detail : queue
          ) : (
            <Group orientation="horizontal">
              <Panel id="risk-queue" defaultSize="29%" minSize="268px" maxSize="45%">
                {queue}
              </Panel>
              <Separator aria-label="调整风险台账宽度" className="group grid w-3 place-items-center">
                <span className="h-8 w-0 border-l-[0.5px] border-slate-7 group-hover:border-blue-9 group-focus-visible:border-blue-9" aria-hidden="true" />
              </Separator>
              <Panel id="risk-detail" defaultSize="71%" minSize="380px">
                {detail}
              </Panel>
            </Group>
          )}
        </>
      ) : status !== 'error' ? <p role="status" className="px-1 py-2 text-[13px] text-slate-11">正在载入质检结果</p> : null}

      {expanded && selectedIssue ? <EvidenceDialog issue={selectedIssue} onClose={() => setExpanded(false)} /> : null}
      <AnimatePresence>
        {toast ? (
          <motion.div
            role="status"
            initial={reducedMotion ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0, transition: { duration: 0 } } : { opacity: 0, y: 4 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="fixed right-4 bottom-4 z-40 max-w-[calc(100%-2rem)] rounded-[var(--radius-control)] bg-slate-12 px-3.5 py-2 text-[13px] text-slate-1"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
