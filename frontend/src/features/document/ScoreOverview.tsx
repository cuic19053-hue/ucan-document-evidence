import { ListFilter } from 'lucide-react'
import { Badge, Meter, Mono } from '../../components/ui'
import { dimensionTone, recommendationTone } from './tone'
import type { Dimension, RunSummary } from '../../store/document-store'

type ScoreOverviewProps = {
  overall: number
  recommendation: string
  dimensions: Dimension[]
  summary: RunSummary
  openCount: number
  activeDimension: string | null
  onSelectDimension: (key: string | null) => void
}

export function ScoreOverview({
  overall, recommendation, dimensions, summary, openCount, activeDimension, onSelectDimension,
}: ScoreOverviewProps) {
  const hasScore = summary.rules > 0

  return (
    <section aria-labelledby="score-title" className="grid overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 bg-white min-[900px]:grid-cols-[13rem_minmax(0,1fr)]">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b-[0.5px] border-slate-6 bg-slate-1 px-4 py-3 min-[900px]:flex-col min-[900px]:items-start min-[900px]:justify-center min-[900px]:border-r-[0.5px] min-[900px]:border-b-0">
        <div>
          <h2 id="score-title" className="text-[15px] font-semibold">综合评分</h2>
          <div className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5 gap-y-1">
            <Mono className="text-[32px] leading-none font-medium tracking-tight">{hasScore ? overall : '—'}</Mono>
            {hasScore ? <Mono className="text-[12px] text-slate-11">/ 100</Mono> : null}
            <Badge className="ml-1" tone={hasScore ? recommendationTone(recommendation) : 'neutral'}>{hasScore ? recommendation : '无适用条款'}</Badge>
          </div>
        </div>
        <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-[12px] text-slate-11">
          <span className="whitespace-nowrap">{summary.passed}/{summary.rules} 条通过</span>
          <span className="whitespace-nowrap">{openCount} 条待处理</span>
        </div>
      </div>
      <ul aria-label="评分维度" className="grid list-none grid-cols-2 gap-[0.5px] bg-slate-6 sm:grid-cols-3 xl:grid-cols-6">
        {dimensions.map(dimension => {
          const active = activeDimension === dimension.key
          const score = dimension.score
          return (
            <li key={dimension.key} className="min-w-0 bg-white">
              <button
                type="button"
                disabled={score === null}
                aria-pressed={active}
                onClick={() => onSelectDimension(active ? null : dimension.key)}
                className="grid h-full w-full grid-rows-[auto_1fr_auto] gap-1.5 px-3 py-2.5 text-left transition-colors duration-[250ms] ease-out enabled:hover:bg-slate-2 focus-visible:-outline-offset-2 aria-pressed:bg-blue-2 aria-pressed:enabled:hover:bg-blue-3"
              >
                <span className="flex items-center justify-between gap-1 text-[12px] font-medium">
                  {dimension.label}
                  {active ? <ListFilter size={13} className="shrink-0 text-blue-11" aria-hidden="true" /> : null}
                </span>
                <span className="flex flex-wrap items-baseline gap-x-1.5">
                  <Mono className="text-[15px] font-semibold">{score ?? '—'}</Mono>
                  <span className="text-[12px] text-slate-11">权重 {dimension.weight}%</span>
                </span>
                {score === null ? (
                  <span className="text-[12px] text-slate-11">无适用条款</span>
                ) : (
                  <div className="space-y-1.5">
                    <Meter value={score} tone={dimensionTone(dimension.state)} height={3} />
                    <span className="block text-[12px] text-slate-11">{dimension.covered}/{dimension.total} 条通过</span>
                  </div>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
