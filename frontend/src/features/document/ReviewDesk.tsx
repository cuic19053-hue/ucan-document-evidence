import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Check, ChevronRight, Download } from 'lucide-react'
import { Badge, Button, MetaRow, Mono, SectionLabel } from '../../components/ui'
import { severityTone } from './tone'
import type { Issue } from '../../store/document-store'

type ReviewDeskProps = {
  issue: Issue | null
  saving: boolean
  statusSaving: boolean
  reportGenerating: boolean
  onSave: (note: string) => void
  onToggle: () => void
  onNext: () => void
  onExport: () => void
}

/**
 * The desk holds the human decision. Everything the machine produced is
 * already on screen, so this panel only carries what the reviewer adds:
 * who owns the clause, when it is due, and what was done about it.
 */
export function ReviewDesk({ issue, saving, statusSaving, reportGenerating, onSave, onToggle, onNext, onExport }: ReviewDeskProps) {
  const [note, setNote] = useState('')
  const [dirty, setDirty] = useState(false)

  if (!issue) {
    return (
      <div className="flex h-full items-center justify-center p-6">
        <p className="text-[13px] text-slate-9">处理台待命</p>
      </div>
    )
  }

  const currentNote = dirty ? note : issue.resolution

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-start justify-between gap-3 border-b-[0.5px] border-slate-4 px-4 pb-2.5 pt-3.5">
        <div className="min-w-0">
          <SectionLabel>处理台</SectionLabel>
          <div className="mt-1 flex items-center gap-1.5">
            <Mono className="text-[12px] text-slate-9">{issue.id}</Mono>
            <Badge tone={severityTone[issue.severity]}>{issue.severity}</Badge>
          </div>
        </div>
        <button
          type="button"
          onClick={onNext}
          className="inline-flex shrink-0 items-center gap-0.5 rounded-[var(--radius-control)] px-1.5 py-1 text-[12px] text-slate-11 transition-colors duration-[250ms] ease-out hover:bg-slate-3 hover:text-slate-12"
        >
          下一条
          <ChevronRight size={12} strokeWidth={1.9} />
        </button>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="px-4 py-3">
          <h3 className="text-[13px] font-semibold leading-snug text-slate-12">{issue.title}</h3>

          <dl className="mt-3">
            <MetaRow label="责任席位">{issue.owner}</MetaRow>
            <MetaRow label="复核节点">{issue.deadline}</MetaRow>
            <MetaRow label="评分维度">{issue.dimensionLabel}</MetaRow>
            <MetaRow label="页码对照" mono>
              {issue.tenderPage} 对 {issue.responsePage}
            </MetaRow>
          </dl>
        </div>

        <div className="border-t-[0.5px] border-slate-4 px-4 py-3">
          <div className="flex items-center justify-between gap-2">
            <SectionLabel>处理记录</SectionLabel>
            {issue.handled ? (
              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-jade-11">
                <Check size={11} strokeWidth={2.4} />
                已闭环
              </span>
            ) : null}
          </div>

          <textarea
            value={currentNote}
            onChange={event => {
              setNote(event.target.value)
              setDirty(true)
            }}
            disabled={issue.handled || saving || statusSaving}
            rows={4}
            placeholder="记录处理结论与依据"
            aria-label="处理记录"
            className="mt-2 w-full resize-none rounded-[var(--radius-control)] border-[0.5px] border-slate-4 bg-white px-3 py-2 text-[13px] leading-relaxed text-slate-12 outline-none transition-colors duration-[250ms] ease-out placeholder:text-slate-9 focus:border-blue-9 disabled:bg-slate-2 disabled:text-slate-10"
          />

          <div className="mt-2 flex items-center gap-2">
            {issue.handled ? (
              <Button variant="ghost" size="sm" disabled={statusSaving} onClick={onToggle}>
                {statusSaving ? '正在回写' : '恢复待处理'}
              </Button>
            ) : (
              <Button
                variant="primary"
                size="sm"
                disabled={saving || statusSaving}
                onClick={() => onSave(currentNote)}
              >
                <Check size={12} strokeWidth={2.2} />
                {saving ? '正在写入' : '保存处理记录'}
              </Button>
            )}

            <AnimatePresence>
              {dirty && !issue.handled ? (
                <motion.span
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
                  className="text-[12px] text-slate-9"
                >
                  有未保存内容
                </motion.span>
              ) : null}
            </AnimatePresence>
          </div>
        </div>

        <div className="border-t-[0.5px] border-slate-4 px-4 py-3">
          <Button variant="secondary" size="sm" disabled={reportGenerating} onClick={onExport} className="w-full">
            <Download size={12} strokeWidth={1.9} />
            {reportGenerating ? '报告生成中' : '导出质检报告'}
          </Button>
        </div>
      </div>
    </div>
  )
}
