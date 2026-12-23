import { motion } from 'motion/react'
import { Meter, Mono } from '../../components/ui'
import { dimensionTone, recommendationTone } from './tone'
import type { Dimension } from '../../store/document-store'

type ScoreOverviewProps = {
  overall: number
  recommendation: string
  dimensions: Dimension[]
  activeDimension?: string | null
  onSelectDimension?: (key: string | null) => void
}

/**
 * The score rail sits above the ledger, not beside it. A reviewer first wants
 * to know the verdict and the weak dimension, then goes hunting for clauses.
 * Each dimension doubles as a filter so the number is never decorative.
 */
export function ScoreOverview({
  overall,
  recommendation,
  dimensions,
  activeDimension,
  onSelectDimension,
}: ScoreOverviewProps) {
  const scored = dimensions.filter(dimension => dimension.score !== null)
  const tone = recommendationTone(recommendation)

  return (
    <section className="border-y-[0.5px] border-slate-4 bg-white">
      <div className="grid gap-px bg-slate-4 lg:grid-cols-[200px_1fr]">
        <div className="flex flex-col justify-center gap-2.5 bg-white px-5 py-4">
          <div className="min-w-0">
            <span className="label-caps">综合评分</span>
            <div className="mt-1 flex items-baseline gap-1">
              <motion.span
                key={overall}
                initial={{ opacity: 0, y: -3 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
                className="tnum font-mono text-[34px] font-medium leading-none tracking-[-0.04em] text-slate-12"
              >
                {overall}
              </motion.span>
              <span className="tnum text-[12px] text-slate-9">/ 100</span>
            </div>
          </div>
          <Meter value={overall} tone={tone} height={2} />
        </div>

        <div className="grid grid-cols-2 gap-px bg-slate-4 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-6">
          {scored.map(dimension => {
            const dimensionToneValue = dimensionTone(dimension.state)
            const active = activeDimension === dimension.key
            return (
              <button
                key={dimension.key}
                type="button"
                aria-pressed={active}
                onClick={() => onSelectDimension?.(active ? null : dimension.key)}
                className={[
                  'group flex flex-col justify-between gap-2 bg-white px-4 py-3 text-left transition-colors duration-[250ms] ease-out',
                  active ? 'bg-slate-3' : 'hover:bg-slate-1',
                ].join(' ')}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] leading-tight text-slate-11">{dimension.label}</span>
                  <Mono className="shrink-0 text-[12px] text-slate-9">{dimension.weight}%</Mono>
                </div>

                <div className="flex items-end justify-between gap-2">
                  <span className="tnum font-mono text-[14px] font-medium leading-none text-slate-12">
                    {dimension.score}
                  </span>
                  <span className={[
                    'tnum text-[12px]',
                    dimensionToneValue === 'red'
                      ? 'text-red-11'
                      : dimensionToneValue === 'amber'
                        ? 'text-amber-11'
                        : dimension.issues
                          ? 'text-slate-9'
                          : 'text-jade-11',
                  ].join(' ')}>
                    {dimension.issues ? `${dimension.issues} 项待处理` : '已通过'}
                  </span>
                </div>

                <Meter value={dimension.score ?? 0} tone={dimensionToneValue} height={2} />
              </button>
            )
          })}
        </div>
      </div>

      {activeDimension ? (
        <div className="flex items-center gap-2 border-t-[0.5px] border-slate-4 bg-slate-1 px-5 py-1.5">
          <span className="text-[12px] text-slate-9">
            已按「{scored.find(item => item.key === activeDimension)?.label}」筛选风险队列
          </span>
          <button
            type="button"
            onClick={() => onSelectDimension?.(null)}
            className="text-[12px] text-blue-11 underline underline-offset-2 hover:text-blue-12"
          >
            取消筛选
          </button>
        </div>
      ) : null}
    </section>
  )
}
