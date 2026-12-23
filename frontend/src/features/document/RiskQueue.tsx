import { AnimatePresence, motion } from 'motion/react'
import { Check, Search } from 'lucide-react'
import { Mono } from '../../components/ui'
import { severityTone } from './tone'
import type { FilterKey, Issue } from '../../store/document-store'

type RiskQueueProps = {
  issues: Issue[]
  selectedId: string | null
  filter: FilterKey
  query: string
  onSelect: (id: string) => void
  onFilter: (filter: FilterKey) => void
  onQuery: (query: string) => void
}

const filters: FilterKey[] = ['全部', '高风险', '待处理', '已处理']

/**
 * The queue is a ledger, not a card list. Each row is one line of the audit
 * trail: index, clause, dimension, grade. The grade is the only coloured
 * element, so a scan down the column reads as a severity histogram.
 */
export function RiskQueue({ issues, selectedId, filter, query, onSelect, onFilter, onQuery }: RiskQueueProps) {
  const counts = {
    '全部': issues.length,
    '高风险': issues.filter(issue => issue.severity === '高风险').length,
    '待处理': issues.filter(issue => !issue.handled).length,
    '已处理': issues.filter(issue => issue.handled).length,
  }
  const openCount = counts['待处理']

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="border-b-[0.5px] border-slate-4 px-4 pb-3 pt-3.5">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[13px] font-semibold text-slate-12">风险台账</h2>
          <Mono className="text-[12px] text-slate-9">{openCount} 条待闭环</Mono>
        </div>

        <div className="mt-2.5 flex gap-0.5">
          {filters.map(key => (
            <button
              key={key}
              type="button"
              aria-pressed={filter === key}
              onClick={() => onFilter(key)}
              className={[
                'inline-flex items-center gap-1 rounded-[3px] px-2 py-[3px] text-[12px] transition-colors duration-[250ms] ease-out',
                filter === key
                  ? 'bg-slate-12 text-slate-1'
                  : 'text-slate-9 hover:bg-slate-3 hover:text-slate-12',
              ].join(' ')}
            >
              {key}
              <span className={filter === key ? 'tnum text-slate-4' : 'tnum text-slate-8'}>{counts[key]}</span>
            </button>
          ))}
        </div>

        <label className="mt-2.5 flex items-center gap-2 border-b-[0.5px] border-slate-5 py-1 transition-colors duration-[250ms] ease-out focus-within:border-blue-9">
          <Search size={13} className="shrink-0 text-slate-9" strokeWidth={1.8} />
          <input
            value={query}
            onChange={event => onQuery(event.target.value)}
            placeholder="搜索条款、责任席位或编号"
            aria-label="搜索条款、责任席位或编号"
            className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-12 outline-none placeholder:text-slate-9"
          />
        </label>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <AnimatePresence initial={false} mode="popLayout">
          {issues.map(issue => {
            const selected = issue.id === selectedId
            const tone = severityTone[issue.severity]
            return (
              <motion.button
                key={issue.id}
                type="button"
                layout
                onClick={() => onSelect(issue.id)}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25, ease: [0, 0, 0.2, 1] }}
                className={[
                  'flex w-full items-start gap-2.5 border-b-[0.5px] border-slate-3 px-4 py-2.5 text-left transition-colors duration-[250ms] ease-out',
                  selected ? 'bg-slate-3' : 'hover:bg-slate-1',
                ].join(' ')}
              >
                <span className={[
                  'tnum w-4 shrink-0 pt-px font-mono text-[12px] leading-5',
                  selected ? 'text-slate-12' : 'text-slate-8',
                ].join(' ')}>
                  {issue.number}
                </span>

                <span className="min-w-0 flex-1">
                  <span className={[
                    'block truncate text-[13px] leading-5',
                    issue.handled ? 'text-slate-10' : 'text-slate-12',
                  ].join(' ')}>
                    {issue.title}
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5 text-[12px] leading-4 text-slate-9">
                    <span className="truncate">{issue.clause}</span>
                    <span aria-hidden="true" className="text-slate-7">/</span>
                    <span className="truncate">{issue.owner}</span>
                  </span>
                </span>

                <span className="flex shrink-0 flex-col items-end gap-1">
                  {issue.handled ? (
                    <span className="inline-flex h-[18px] w-[18px] items-center justify-center rounded-full bg-jade-3 text-jade-11">
                      <Check size={11} strokeWidth={2.4} />
                    </span>
                  ) : (
                    <span
                      className={[
                        'rounded-[3px] px-1.5 py-px text-[12px] font-medium leading-4',
                        tone === 'red'
                          ? 'bg-red-3 text-red-11'
                          : tone === 'amber'
                            ? 'bg-amber-3 text-amber-12'
                            : 'bg-blue-3 text-blue-12',
                      ].join(' ')}
                    >
                      {issue.severity}
                    </span>
                  )}
                  <span className="tnum text-[12px] leading-4 text-slate-8">{issue.confidence}%</span>
                </span>
              </motion.button>
            )
          })}
        </AnimatePresence>

        {issues.length === 0 ? (
          <div className="px-4 py-10">
            <p className="text-[13px] text-slate-11">没有匹配的风险</p>
            <button
              type="button"
              onClick={() => {
                onFilter('全部')
                onQuery('')
              }}
              className="mt-1.5 text-[12px] text-blue-11 underline underline-offset-2 hover:text-blue-12"
            >
              清除筛选
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
