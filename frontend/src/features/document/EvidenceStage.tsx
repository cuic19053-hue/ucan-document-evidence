import { motion } from 'motion/react'
import { Maximize2 } from 'lucide-react'
import { Badge, Mono, SectionLabel } from '../../components/ui'
import { matchStateLabel, matchStateTone } from './tone'
import type { Issue } from '../../store/document-store'

type EvidenceStageProps = {
  issue: Issue | null
  onExpand: () => void
  /** The expanded dialog renders its own title, so the stage header is hidden. */
  hideHeader?: boolean
}

function QuoteBlock({
  side,
  label,
  quote,
  page,
  tone,
}: {
  side: string
  label: string
  quote: string
  page: string
  tone: 'blue' | 'red'
}) {
  const missing = quote.includes('未检出')

  return (
    <div className="flex min-w-0 flex-col">
      <header className="flex items-baseline justify-between gap-2 border-b-[0.5px] border-slate-4 pb-1.5">
        <div className="flex items-baseline gap-2">
          <span className="text-[13px] font-semibold text-slate-12">{side}</span>
          <span className="text-[12px] text-slate-9">{label}</span>
        </div>
        <Mono className="text-[12px] text-slate-9">{page}</Mono>
      </header>

      <div className={[
        'mt-2.5 rounded-[var(--radius-row)] border-[0.5px] p-3',
        missing
          ? 'border-red-9/25 bg-red-2'
          : tone === 'blue'
            ? 'border-blue-9/20 bg-blue-2'
            : 'border-slate-4 bg-slate-1',
      ].join(' ')}>
        <span className={[
          'text-[12px] font-medium',
          missing ? 'text-red-11' : tone === 'blue' ? 'text-blue-12' : 'text-slate-11',
        ].join(' ')}>
          {missing ? '未检出对应表述' : '原文摘录'}
        </span>
        <p className={[
          'mt-1.5 text-[13px] leading-relaxed',
          missing ? 'text-red-11' : 'text-slate-12',
        ].join(' ')}>
          {quote}
        </p>
      </div>
    </div>
  )
}

/**
 * Term chips are the mechanism behind the score. They show exactly which
 * expressions the engine found and which the response file never mentions,
 * so a reviewer can judge the verdict instead of trusting it.
 */
function TermMatrix({ issue }: { issue: Issue }) {
  const terms = issue.matchedTerms?.length || issue.missingTerms?.length
    ? [...issue.matchedTerms, ...issue.missingTerms]
    : []

  if (!terms.length) return null

  return (
    <div>
      <SectionLabel>关键表述核验</SectionLabel>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {issue.matchedTerms?.map(term => (
          <span
            key={`m-${term}`}
            className="inline-flex items-center gap-1 rounded-[3px] bg-jade-3 px-1.5 py-px text-[12px] text-jade-12"
          >
            <span aria-hidden="true" className="font-mono text-[11px]">✓</span>
            {term}
          </span>
        ))}
        {issue.missingTerms?.map(term => (
          <span
            key={`x-${term}`}
            className="inline-flex items-center gap-1 rounded-[3px] border-[0.5px] border-dashed border-red-9/40 px-1.5 py-px text-[12px] text-red-11"
          >
            <span aria-hidden="true" className="font-mono text-[11px]">✕</span>
            {term}
          </span>
        ))}
      </div>
    </div>
  )
}

export function EvidenceStage({ issue, onExpand, hideHeader = false }: EvidenceStageProps) {
  if (!issue) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <p className="text-[13px] text-slate-9">在左侧台账中选择一条风险查看证据对照</p>
      </div>
    )
  }

  const tone = matchStateTone[issue.matchState]

  return (
    <div className="flex h-full min-h-0 flex-col">
      {hideHeader ? null : (
        <header className="flex items-start justify-between gap-4 border-b-[0.5px] border-slate-4 px-5 py-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <SectionLabel>{issue.clause}</SectionLabel>
              <Badge tone={tone}>{matchStateLabel[issue.matchState]}</Badge>
              <span className="text-[12px] text-slate-9">{issue.kind}</span>
            </div>
            <h2 className="mt-1.5 text-[15px] font-semibold leading-snug text-slate-12">{issue.title}</h2>
          </div>

          <button
            type="button"
            onClick={onExpand}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-[var(--radius-control)] border-[0.5px] border-slate-6 bg-white px-2.5 py-1 text-[12px] text-slate-11 transition-colors duration-[250ms] ease-out hover:border-slate-8 hover:bg-slate-1 hover:text-slate-12"
          >
            <Maximize2 size={12} strokeWidth={1.8} />
            放大
          </button>
        </header>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
        <div className="grid gap-x-5 gap-y-4 md:grid-cols-[1fr_72px_1fr]">
          <QuoteBlock
            side="招标要求"
            label="采购需求原文"
            quote={issue.tenderQuote}
            page={issue.tenderPage}
            tone="blue"
          />

          <div className="flex flex-row items-center justify-center gap-2 md:flex-col">
            <div className="text-center">
              <div className="tnum font-mono text-[18px] font-medium leading-none text-slate-12">
                {issue.confidence}%
              </div>
              <div className="mt-1 text-[12px] leading-4 text-slate-9">匹配置信度</div>
            </div>
            <div className="h-px w-8 bg-slate-5 md:h-8 md:w-px" aria-hidden="true" />
          </div>

          <QuoteBlock
            side="投标响应"
            label="响应文件原文"
            quote={issue.responseQuote}
            page={issue.responsePage}
            tone="red"
          />
        </div>

        <div className="mt-5 border-t-[0.5px] border-slate-4 pt-4">
          <TermMatrix issue={issue} />
        </div>

        <motion.div
          layout
          className="mt-4 grid gap-px overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-slate-4 sm:grid-cols-3"
        >
          <div className="bg-white px-3.5 py-3">
            <SectionLabel>核验结论</SectionLabel>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-12">{issue.finding}</p>
          </div>
          <div className="bg-white px-3.5 py-3">
            <SectionLabel>风险影响</SectionLabel>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-12">{issue.impact}</p>
          </div>
          <div className="bg-white px-3.5 py-3">
            <SectionLabel>处理动作</SectionLabel>
            <p className="mt-1.5 text-[13px] leading-relaxed text-slate-12">{issue.suggestion}</p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
