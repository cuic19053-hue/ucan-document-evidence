import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import { AlertCircle, Download, Maximize2, RotateCcw, X } from 'lucide-react'
import { apiDownload, apiGet, apiPost, apiUpload } from '../../api'
import { Badge, Button, Mono, SectionLabel } from '../../components/ui'
import { useDocumentStore, type Issue } from '../../store/document-store'
import { EvidenceStage } from './EvidenceStage'
import { ReviewDesk } from './ReviewDesk'
import { RiskQueue } from './RiskQueue'
import { ScoreOverview } from './ScoreOverview'
import { UploadSlot } from './UploadSlot'
import { useMediaQuery } from '../../hooks/use-media-query'
import type { Dimension, FilesMeta } from '../../store/document-store'

type RunPayload = {
  id: string
  status: 'reviewing' | 'scanning'
  progress: number
  overall: number
  recommendation: string
  dimensions: Dimension[]
  summary: {
    rules: number
    passed: number
    issues: number
    highRisk: number
    mediumRisk: number
    lowRisk: number
    tenderPages: number
    responsePages: number
    tenderChars: number
    responseChars: number
  }
  files: FilesMeta
  issues: Issue[]
  handledIds: string[]
  resolutionLog: Record<string, string>
}

type ReportPayload = {
  id: string
  status: string
  fileName: string
  downloadUrl: string
  overall: number
  recommendation: string
}

export function DocumentWorkbench() {
  const issues = useDocumentStore(state => state.issues)
  const dimensions = useDocumentStore(state => state.dimensions)
  const overall = useDocumentStore(state => state.overall)
  const recommendation = useDocumentStore(state => state.recommendation)
  const summary = useDocumentStore(state => state.summary)
  const files = useDocumentStore(state => state.files)
  const selectedId = useDocumentStore(state => state.selectedId)
  const filter = useDocumentStore(state => state.filter)
  const query = useDocumentStore(state => state.query)
  const dimension = useDocumentStore(state => state.dimension)
  const status = useDocumentStore(state => state.status)
  const error = useDocumentStore(state => state.error)
  const uploading = useDocumentStore(state => state.uploading)
  const uploadError = useDocumentStore(state => state.uploadError)
  const reportOpen = useDocumentStore(state => state.reportOpen)
  const reportError = useDocumentStore(state => state.reportError)
  const toast = useDocumentStore(state => state.toast)

  const [saving, setSaving] = useState(false)
  const [statusSaving, setStatusSaving] = useState(false)
  const [reportGenerating, setReportGenerating] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const toastTimer = useRef<number | null>(null)
  const stacked = useMediaQuery('(max-width: 1023px)')

  const notify = useCallback((message: string) => {
    useDocumentStore.getState().setToast(message)
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    toastTimer.current = window.setTimeout(() => useDocumentStore.getState().setToast(''), 2800)
  }, [])

  const loadRun = useCallback(async () => {
    const store = useDocumentStore.getState()
    store.setStatus('loading')
    try {
      const payload = await apiGet<RunPayload>('/api/document-qa/runs/run-04')
      store.setRun({
        issues: payload.issues,
        dimensions: payload.dimensions,
        overall: payload.overall,
        recommendation: payload.recommendation,
        summary: payload.summary,
        files: payload.files,
        handledIds: payload.handledIds,
        resolutionLog: payload.resolutionLog,
      })
      store.setStatus('ready')
    } catch (error) {
      store.setStatus('error', error instanceof Error ? error.message : '评审服务不可用')
    }
  }, [])

  useEffect(() => {
    void loadRun()
  }, [loadRun])

  useEffect(() => () => {
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
  }, [])

  const filteredIssues = useMemo(() => {
    const normalized = query.trim().toLowerCase()
    const rank = { '高风险': 0, '中风险': 1, '低风险': 2 }
    return issues
      .filter(issue => {
        if (dimension && issue.dimension !== dimension) return false
        if (filter === '高风险' && issue.severity !== '高风险') return false
        if (filter === '待处理' && issue.handled) return false
        if (filter === '已处理' && !issue.handled) return false
        if (!normalized) return true
        return [issue.id, issue.title, issue.kind, issue.clause, issue.dimensionLabel, issue.owner]
          .some(value => value.toLowerCase().includes(normalized))
      })
      .sort((left, right) => {
        const handledDelta = Number(left.handled) - Number(right.handled)
        if (handledDelta !== 0) return handledDelta
        const severityDelta = rank[left.severity] - rank[right.severity]
        return severityDelta !== 0 ? severityDelta : right.confidence - left.confidence
      })
  }, [issues, filter, query, dimension])

  const selectedIssue = useMemo(
    () => issues.find(issue => issue.id === selectedId) ?? filteredIssues[0] ?? null,
    [issues, selectedId, filteredIssues],
  )

  const uploadFile = async (kind: 'tender' | 'response', file: File) => {
    const store = useDocumentStore.getState()
    store.setUploading(kind)
    try {
      const payload = await apiUpload<RunPayload>('/api/document-qa/runs/run-04/upload', file, { kind })
      store.setRun({
        issues: payload.issues,
        dimensions: payload.dimensions,
        overall: payload.overall,
        recommendation: payload.recommendation,
        summary: payload.summary,
        files: payload.files,
        handledIds: payload.handledIds,
        resolutionLog: payload.resolutionLog,
      })
      store.setStatus('ready')
      store.setUploading(null)
      notify(`${kind === 'tender' ? '招标文件' : '投标响应文件'}已解析并重新评分`)
    } catch (error) {
      store.setUploadError(error instanceof Error ? error.message : '文件解析失败')
    }
  }

  const clearFile = async () => {
    const store = useDocumentStore.getState()
    store.setUploading('tender')
    try {
      const payload = await apiPost<RunPayload>('/api/document-qa/runs/run-04/reset')
      store.setRun({
        issues: payload.issues,
        dimensions: payload.dimensions,
        overall: payload.overall,
        recommendation: payload.recommendation,
        summary: payload.summary,
        files: payload.files,
        handledIds: payload.handledIds,
        resolutionLog: payload.resolutionLog,
      })
      store.setUploading(null)
      notify('已恢复为示例文件')
    } catch (error) {
      store.setUploadError(error instanceof Error ? error.message : '操作失败')
    }
  }

  const saveResolution = async (note: string) => {
    if (!selectedIssue || saving) return
    const store = useDocumentStore.getState()
    setSaving(true)
    const text = note.trim() || '已完成差异复核，修订后重新提交质检。'
    try {
      const payload = await apiPost<{ issue: Issue; handledIds: string[]; resolutionLog?: Record<string, string> }>(
        `/api/document-qa/issues/${encodeURIComponent(selectedIssue.id)}/resolution`,
        { note: text },
      )
      store.applyIssue({ ...payload.issue, handled: true, resolution: text }, payload.handledIds)
      store.setHandled(payload.handledIds, payload.resolutionLog)
      notify('处理记录已写入')
    } catch (error) {
      notify(error instanceof Error ? error.message : '写入失败，请重试')
    } finally {
      setSaving(false)
    }
  }

  const toggleHandled = async () => {
    if (!selectedIssue || statusSaving) return
    const store = useDocumentStore.getState()
    setStatusSaving(true)
    const next = !selectedIssue.handled
    try {
      const payload = await apiPost<{ issue: Issue; handledIds: string[] }>(
        `/api/document-qa/issues/${encodeURIComponent(selectedIssue.id)}/status`,
        { handled: next },
      )
      store.applyIssue({ ...payload.issue, handled: next }, payload.handledIds)
      store.setHandled(payload.handledIds)
      notify(next ? '已标记为已处理' : '已恢复待处理')
    } catch (error) {
      notify(error instanceof Error ? error.message : '状态同步失败')
    } finally {
      setStatusSaving(false)
    }
  }

  const exportReport = async () => {
    if (reportGenerating) return
    const store = useDocumentStore.getState()
    setReportGenerating(true)
    try {
      const report = await apiPost<ReportPayload>('/api/document-qa/runs/run-04/report')
      store.setReport({ reportUrl: report.downloadUrl, reportFileName: report.fileName, reportOpen: true, reportError: '' })
      const file = await apiDownload(report.downloadUrl)
      const url = URL.createObjectURL(file.blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = file.filename || report.fileName
      document.body.append(anchor)
      anchor.click()
      window.setTimeout(() => {
        anchor.remove()
        URL.revokeObjectURL(url)
      }, 8000)
      notify('质检报告已下载')
    } catch (error) {
      store.setReport({ reportOpen: true, reportError: error instanceof Error ? error.message : '报告生成失败' })
    } finally {
      setReportGenerating(false)
    }
  }

  const selectNext = () => {
    if (filteredIssues.length < 2) return
    const index = filteredIssues.findIndex(issue => issue.id === selectedIssue?.id)
    useDocumentStore.getState().setSelected(filteredIssues[(index + 1) % filteredIssues.length].id)
  }

  const openCount = issues.filter(issue => !issue.handled).length

  return (
    <div className="mx-auto flex w-full max-w-[1680px] flex-col px-5 pb-8 pt-5 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <SectionLabel>UCAN 赛题 29</SectionLabel>
            <span aria-hidden="true" className="text-slate-7">/</span>
            <span className="text-[12px] text-slate-9">投标文件 AI 全量质检</span>
          </div>
          <h1 className="mt-1.5 text-[22px] font-semibold leading-tight tracking-[-0.02em] text-slate-12">
            标书评审工作台
          </h1>
        </div>

        <div className="flex items-center gap-2">
          {status === 'error' ? (
            <Badge tone="red">
              <AlertCircle size={11} strokeWidth={2} />
              {error}
            </Badge>
          ) : null}
          <Button variant="ghost" size="sm" onClick={() => void loadRun()} disabled={status === 'loading'}>
            <RotateCcw size={12} strokeWidth={1.9} />
            {status === 'loading' ? '加载中' : '重新评审'}
          </Button>
        </div>
      </header>

      <section className="mb-4 grid gap-3 lg:grid-cols-[1fr_1fr_auto]">
        <UploadSlot
          role="招标文件"
          hint="上传招标公告或招标文件"
          file={files.tender}
          isSample={files.sample}
          busy={uploading === 'tender'}
          error={uploading === 'tender' ? uploadError : ''}
          onSelect={file => void uploadFile('tender', file)}
          onClear={() => void clearFile()}
        />
        <UploadSlot
          role="投标响应文件"
          hint="上传待复核的投标文件"
          file={files.response}
          isSample={files.sample}
          busy={uploading === 'response'}
          error={uploading === 'response' ? uploadError : ''}
          onSelect={file => void uploadFile('response', file)}
          onClear={() => void clearFile()}
        />
        <div className="flex flex-col justify-center gap-1 rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-white px-4 py-3 lg:min-w-[176px]">
          <SectionLabel>评审范围</SectionLabel>
          <div className="flex items-baseline justify-between gap-4 text-[12px]">
            <span className="text-slate-9">核验条款</span>
            <Mono className="text-slate-12">{summary?.rules ?? 0}</Mono>
          </div>
          <div className="flex items-baseline justify-between gap-4 text-[12px]">
            <span className="text-slate-9">已响应</span>
            <Mono className="text-slate-12">{summary?.passed ?? 0}</Mono>
          </div>
          <div className="flex items-baseline justify-between gap-4 text-[12px]">
            <span className="text-slate-9">待闭环</span>
            <Mono className={openCount > 0 ? 'text-amber-11' : 'text-jade-11'}>{openCount}</Mono>
          </div>
        </div>
      </section>

      <div className="mb-4">
        <ScoreOverview
          overall={overall}
          recommendation={recommendation}
          dimensions={dimensions}
          activeDimension={dimension}
          onSelectDimension={key => useDocumentStore.getState().setDimension(key)}
        />
      </div>

      {stacked ? (
        <div className="flex flex-col gap-3">
          <div className="h-[420px] overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-white">
            <RiskQueue
              issues={filteredIssues}
              selectedId={selectedIssue?.id ?? null}
              filter={filter}
              query={query}
              onSelect={id => useDocumentStore.getState().setSelected(id)}
              onFilter={next => useDocumentStore.getState().setFilter(next)}
              onQuery={next => useDocumentStore.getState().setQuery(next)}
            />
          </div>

          <div className="overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-white">
            <div className="h-[520px]">
              <EvidenceStage issue={selectedIssue} onExpand={() => setExpanded(true)} />
            </div>
            <div className="h-[340px] border-t-[0.5px] border-slate-4">
              <ReviewDesk
                issue={selectedIssue}
                saving={saving}
                statusSaving={statusSaving}
                reportGenerating={reportGenerating}
                onSave={note => void saveResolution(note)}
                onToggle={() => void toggleHandled()}
                onNext={selectNext}
                onExport={() => void exportReport()}
              />
            </div>
          </div>
        </div>
      ) : (
        <Group orientation="horizontal" className="min-h-[640px]">
          <Panel defaultSize="27%" minSize="20%" maxSize="40%">
            <div className="h-full overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-white">
              <RiskQueue
                issues={filteredIssues}
                selectedId={selectedIssue?.id ?? null}
                filter={filter}
                query={query}
                onSelect={id => useDocumentStore.getState().setSelected(id)}
                onFilter={next => useDocumentStore.getState().setFilter(next)}
                onQuery={next => useDocumentStore.getState().setQuery(next)}
              />
            </div>
          </Panel>

          <Separator className="group relative w-px bg-slate-4 outline-none">
            <span className="absolute inset-y-0 -left-1 -right-1 transition-colors duration-[250ms] ease-out group-hover:bg-blue-9/20 group-focus-visible:bg-blue-9/30" />
          </Separator>

          <Panel defaultSize="73%" minSize="45%">
            <div className="flex h-full flex-col overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-white">
              <div className="min-h-0 flex-1">
                <EvidenceStage issue={selectedIssue} onExpand={() => setExpanded(true)} />
              </div>
              <div className="h-[318px] shrink-0 border-t-[0.5px] border-slate-4">
                <ReviewDesk
                  issue={selectedIssue}
                  saving={saving}
                  statusSaving={statusSaving}
                  reportGenerating={reportGenerating}
                  onSave={note => void saveResolution(note)}
                  onToggle={() => void toggleHandled()}
                  onNext={selectNext}
                  onExport={() => void exportReport()}
                />
              </div>
            </div>
          </Panel>
        </Group>
      )}

      <AnimatePresence>
        {expanded && selectedIssue ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-12/45 p-6"
            role="presentation"
            onClick={() => setExpanded(false)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="证据对照"
              onClick={event => event.stopPropagation()}
              className="flex max-h-[86vh] w-full max-w-[1080px] flex-col overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-5 bg-slate-1"
            >
              <header className="flex items-start justify-between gap-4 border-b-[0.5px] border-slate-4 px-5 py-3.5">
                <div>
                  <SectionLabel>{selectedIssue.clause}</SectionLabel>
                  <h2 className="mt-1 text-[15px] font-semibold text-slate-12">{selectedIssue.title}</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setExpanded(false)}
                  className="rounded-[3px] p-1 text-slate-9 transition-colors duration-[250ms] ease-out hover:bg-slate-4 hover:text-slate-12"
                  aria-label="关闭"
                >
                  <X size={16} strokeWidth={1.8} />
                </button>
              </header>

              <div className="min-h-0 flex-1 overflow-y-auto">
                <EvidenceStage issue={selectedIssue} onExpand={() => undefined} hideHeader />
              </div>
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {reportOpen ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-12/45 p-6"
            role="presentation"
            onClick={() => useDocumentStore.getState().setReport({ reportOpen: false })}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.98, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98, y: 8 }}
              transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label="质检报告"
              onClick={event => event.stopPropagation()}
              className="w-full max-w-[460px] rounded-[var(--radius-panel)] border-[0.5px] border-slate-5 bg-white p-5"
            >
              <div className="flex items-start justify-between gap-4">
                <div>
                  <SectionLabel>DOC-QA-04</SectionLabel>
                  <h2 className="mt-1 text-[15px] font-semibold text-slate-12">
                    {reportError ? '报告生成失败' : '质检报告已准备'}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => useDocumentStore.getState().setReport({ reportOpen: false })}
                  className="rounded-[3px] p-1 text-slate-9 transition-colors duration-[250ms] ease-out hover:bg-slate-3 hover:text-slate-12"
                  aria-label="关闭"
                >
                  <X size={16} strokeWidth={1.8} />
                </button>
              </div>

              {reportError ? (
                <p className="mt-3 rounded-[var(--radius-row)] bg-red-2 px-3 py-2 text-[13px] text-red-11">{reportError}</p>
              ) : (
                <>
                  <dl className="mt-4 border-t-[0.5px] border-slate-4">
                    <div className="flex items-baseline justify-between gap-3 border-b-[0.5px] border-slate-4 py-2">
                      <dt className="text-[12px] text-slate-9">综合评分</dt>
                      <dd className="tnum font-mono text-[13px] text-slate-12">{overall}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 border-b-[0.5px] border-slate-4 py-2">
                      <dt className="text-[12px] text-slate-9">提交建议</dt>
                      <dd className="text-[13px] text-slate-12">{recommendation}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 border-b-[0.5px] border-slate-4 py-2">
                      <dt className="text-[12px] text-slate-9">待闭环风险</dt>
                      <dd className="tnum text-[13px] text-slate-12">{openCount}</dd>
                    </div>
                    <div className="flex items-baseline justify-between gap-3 py-2">
                      <dt className="text-[12px] text-slate-9">核验条款</dt>
                      <dd className="tnum text-[13px] text-slate-12">{summary?.rules ?? 0}</dd>
                    </div>
                  </dl>
                  <Button variant="primary" size="md" className="mt-4 w-full" onClick={() => void exportReport()} disabled={reportGenerating}>
                    <Download size={13} strokeWidth={1.9} />
                    {reportGenerating ? '正在下载' : '再次下载 PDF'}
                  </Button>
                </>
              )}
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <AnimatePresence>
        {toast ? (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
            role="status"
            aria-live="polite"
            className="fixed bottom-5 right-5 z-50 rounded-[var(--radius-control)] border-[0.5px] border-slate-6 bg-slate-12 px-3.5 py-2 text-[13px] text-slate-1"
          >
            {toast}
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  )
}
