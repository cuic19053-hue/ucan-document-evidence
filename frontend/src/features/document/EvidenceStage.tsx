import { useLayoutEffect, useRef } from 'react'
import { motion, useReducedMotion } from 'motion/react'
import { Check, X } from 'lucide-react'
import { Badge, Button, Mono } from '../../components/ui'
import type { Issue } from '../../store/document-store'
import { matchStateLabel, matchStateTone } from './tone'

function Excerpt({ label, quote, page, missing = false }: {
  label: string
  quote: string
  page: string
  missing?: boolean
}) {
  return (
    <figure className={`min-w-0 px-4 py-3 ${missing ? 'bg-red-2' : 'bg-slate-1'}`}>
      <figcaption className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-[12px] font-semibold">{label}</span>
        <Mono className={`text-[12px] ${page === '未检出' ? 'text-red-11' : 'text-slate-11'}`}>{page}</Mono>
      </figcaption>
      <blockquote className="mt-2 text-[13px] leading-[1.85] whitespace-pre-line [overflow-wrap:anywhere]">{quote}</blockquote>
    </figure>
  )
}

export function EvidenceStage({ issue }: { issue: Issue }) {
  const reducedMotion = useReducedMotion()
  const matched = issue.matchedTerms ?? []
  const missing = issue.missingTerms ?? []

  return (
    <motion.div
      key={issue.id}
      initial={reducedMotion ? false : { opacity: 0.75 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className="@container px-4 py-4 sm:px-5"
    >
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 className="text-[15px] font-semibold">条款对照</h3>
        <div className="flex flex-wrap items-baseline gap-2">
          <Badge tone={matchStateTone[issue.matchState]}>{matchStateLabel[issue.matchState]}</Badge>
          <span className="text-[12px] text-slate-11">置信度 <Mono className="ml-0.5 text-slate-12">{issue.confidence}%</Mono></span>
        </div>
      </div>
      <div className="grid overflow-hidden rounded-[var(--radius-control)] border-[0.5px] border-slate-6 @lg:grid-cols-2">
        <Excerpt label="招标要求" quote={issue.tenderQuote} page={issue.tenderPage} />
        <div className="min-w-0 border-t-[0.5px] border-slate-6 @lg:border-t-0 @lg:border-l-[0.5px] [&>figure]:h-full">
          <Excerpt label="投标响应" quote={issue.responseQuote} page={issue.responsePage} missing={issue.matchState === 'missing'} />
        </div>
      </div>

      {matched.length || missing.length ? (
        <dl aria-label="关键表述核验" className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-3 gap-y-2 text-[12px]">
          {matched.length ? (
            <>
              <dt className="flex items-center gap-1 text-jade-11"><Check size={13} aria-hidden="true" /> 已匹配</dt>
              <dd className="[overflow-wrap:anywhere]">{matched.join('、')}</dd>
            </>
          ) : null}
          {missing.length ? (
            <>
              <dt className="flex items-center gap-1 text-red-11"><X size={13} aria-hidden="true" /> 未检出</dt>
              <dd className="[overflow-wrap:anywhere]">{missing.join('、')}</dd>
            </>
          ) : null}
        </dl>
      ) : null}

      <dl className="mt-4 divide-y-[0.5px] divide-slate-5 border-t-[0.5px] border-slate-6">
        {[
          ['核验结论', issue.finding],
          ['风险影响', issue.impact],
          ['处理建议', issue.suggestion],
        ].map(([label, detail]) => (
          <div key={label} className="grid grid-cols-[4rem_minmax(0,1fr)] items-baseline gap-3 py-2.5 last:pb-0">
            <dt className="text-[12px] text-slate-11">{label}</dt>
            <dd className="text-[13px] leading-relaxed [overflow-wrap:anywhere]">{detail}</dd>
          </div>
        ))}
      </dl>
    </motion.div>
  )
}

export function EvidenceDialog({ issue, onClose }: { issue: Issue; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const reducedMotion = useReducedMotion()

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="dialog-evidence-title"
      onClose={onClose}
      onClick={event => {
        if (event.target === event.currentTarget) event.currentTarget.close()
      }}
      className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[960px] overflow-y-auto rounded-[var(--radius-panel)] border-[0.5px] border-slate-7 bg-white text-slate-12 backdrop:bg-slate-12/45"
    >
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, y: 4 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: 'easeOut' }}
      >
        <header className="flex items-start justify-between gap-3 border-b-[0.5px] border-slate-6 px-4 py-3 sm:px-5">
          <div>
            <span className="text-[12px] text-slate-11">{issue.clause}</span>
            <h2 id="dialog-evidence-title" className="mt-0.5 text-[15px] font-semibold">{issue.title}</h2>
          </div>
          <Button autoFocus variant="ghost" size="sm" type="button" aria-label="关闭证据对照" onClick={() => dialogRef.current?.close()}>
            <X size={16} aria-hidden="true" />
          </Button>
        </header>
        <EvidenceStage issue={issue} />
      </motion.div>
    </dialog>
  )
}
