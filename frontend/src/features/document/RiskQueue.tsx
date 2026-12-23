import { Check, ChevronRight, Search, X } from 'lucide-react'
import { Badge, Button, Mono } from '../../components/ui'
import { severityTone } from './tone'
import type { FilterKey, Issue } from '../../store/document-store'

type RiskQueueProps = {
  issues: Issue[]
  counts: Record<FilterKey, number>
  selectedId: string | null
  filter: FilterKey
  query: string
  emptyLabel: string
  dimensionLabel?: string
  onSelect: (id: string) => void
  onFilter: (filter: FilterKey) => void
  onQuery: (query: string) => void
  onClearDimension: () => void
  onClear: () => void
}

const filters: FilterKey[] = ['全部', '高风险', '待处理', '已处理']

export function RiskQueue({
  issues, counts, selectedId, filter, query, emptyLabel, dimensionLabel,
  onSelect, onFilter, onQuery, onClearDimension, onClear,
}: RiskQueueProps) {
  const hasFilters = filter !== '全部' || Boolean(query.trim() || dimensionLabel)

  return (
    <section aria-labelledby="risk-title" className="min-w-0">
      <header className="border-b-[0.5px] border-slate-6 px-4 py-3">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="risk-title" tabIndex={-1} className="text-[15px] font-semibold">风险台账</h2>
          <Mono aria-live="polite" className="text-[12px] text-slate-11">{issues.length} 条</Mono>
        </div>

        <div role="group" aria-label="风险筛选" className="mt-3 flex flex-wrap gap-0.5">
          {filters.map(key => (
            <Button
              key={key}
              variant="ghost"
              size="sm"
              type="button"
              aria-pressed={filter === key}
              onClick={() => onFilter(key)}
              className="h-8 gap-1 px-1.5 aria-pressed:bg-blue-3 aria-pressed:text-blue-12"
            >
              {key}
              <span className="tnum font-normal">{counts[key]}</span>
            </Button>
          ))}
        </div>

        <label className="mt-2 flex items-center gap-2 rounded-[var(--radius-control)] border-[0.5px] border-slate-7 px-2.5 focus-within:border-blue-9">
          <Search size={15} className="shrink-0 text-slate-11" aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={event => onQuery(event.target.value)}
            placeholder="搜索条款、编号或负责人"
            aria-label="搜索条款、编号或负责人"
            className="h-8 min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-slate-11"
          />
        </label>
        {dimensionLabel ? (
          <Button type="button" variant="ghost" size="sm" onClick={onClearDimension} aria-label={`取消${dimensionLabel}筛选`} className="mt-2 bg-blue-3 text-blue-12">
            {dimensionLabel}
            <X size={13} aria-hidden="true" />
          </Button>
        ) : null}
      </header>

      {issues.length ? (
        <ul className="m-0 list-none p-0">
          {issues.map(issue => {
            const selected = issue.id === selectedId
            return (
              <li key={issue.id} className="border-b-[0.5px] border-slate-5 last:border-b-0">
                <button
                  type="button"
                  aria-current={selected || undefined}
                  onClick={() => onSelect(issue.id)}
                  className="grid w-full grid-cols-[24px_minmax(0,1fr)_auto] items-start gap-2 px-4 py-3 text-left transition-colors duration-[250ms] ease-out hover:bg-slate-2 focus-visible:-outline-offset-2 aria-[current=true]:bg-blue-2"
                >
                  <Mono aria-hidden="true" className="pt-px text-[12px] leading-5 text-slate-11">{issue.number}</Mono>
                  <span className="min-w-0">
                    <span className="block text-[13px] font-medium leading-5 [overflow-wrap:anywhere]">{issue.title}</span>
                    <span className="mt-0.5 block truncate text-[12px] text-slate-11">{issue.clause}</span>
                  </span>
                  <span className="mt-0.5 flex items-center gap-1.5">
                    <Badge tone={issue.handled ? 'jade' : severityTone[issue.severity]}>
                      {issue.handled ? <Check size={11} aria-hidden="true" /> : null}
                      {issue.handled ? '已处理' : issue.severity}
                    </Badge>
                    <ChevronRight size={13} className={selected ? 'text-blue-11' : 'text-slate-9'} aria-hidden="true" />
                  </span>
                </button>
              </li>
            )
          })}
        </ul>
      ) : (
        <div className="px-4 py-8">
          <p className="text-[13px] text-slate-11">{hasFilters ? '没有符合筛选条件的风险' : emptyLabel}</p>
          {hasFilters ? <Button type="button" variant="ghost" size="sm" className="mt-1 -ml-2 text-blue-11" onClick={onClear}>清除筛选</Button> : null}
        </div>
      )}
    </section>
  )
}
