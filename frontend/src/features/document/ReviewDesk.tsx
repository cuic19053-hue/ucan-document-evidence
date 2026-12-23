import { Check } from 'lucide-react'
import { Badge, Button } from '../../components/ui'
import type { Issue } from '../../store/document-store'

type ReviewDeskProps = {
  issue: Issue
  note: string
  busy: boolean
  saving: boolean
  reopening: boolean
  onChange: (note: string) => void
  onSave: () => void
  onReopen: () => void
}

export function ReviewDesk({ issue, note, busy, saving, reopening, onChange, onSave, onReopen }: ReviewDeskProps) {
  return (
    <section aria-labelledby="review-heading" className="border-t-[0.5px] border-slate-6 bg-slate-1 px-4 py-4 sm:px-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h3 id="review-heading" className="text-[15px] font-semibold">处理记录</h3>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[12px] text-slate-11">
          <span>{issue.owner}</span>
          <span>{issue.deadline}</span>
          <Badge tone={issue.handled ? 'jade' : 'outline'}>{issue.handled ? '已处理' : '待处理'}</Badge>
        </div>
      </div>

      {issue.handled ? (
        <>
          {issue.resolution ? <p className="mt-3 whitespace-pre-wrap text-[13px] [overflow-wrap:anywhere]">{issue.resolution}</p> : null}
          <Button className="mt-3" type="button" disabled={busy} onClick={onReopen}>
            {reopening ? '正在恢复' : '恢复待处理'}
          </Button>
        </>
      ) : (
        <form className="mt-3" onSubmit={event => {
          event.preventDefault()
          if (note.trim()) onSave()
        }}>
          <textarea
            value={note}
            onChange={event => onChange(event.target.value)}
            disabled={busy}
            rows={3}
            placeholder="填写处理结论与依据"
            aria-label="处理结论与依据"
            className="block min-h-20 w-full resize-y rounded-[var(--radius-control)] border-[0.5px] border-slate-7 bg-white px-3 py-2 text-[13px] placeholder:text-slate-11 focus:border-blue-9"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button variant="primary" type="submit" disabled={busy || !note.trim()}>
              <Check size={14} aria-hidden="true" />
              {saving ? '保存中' : '保存并标记已处理'}
            </Button>
            {note !== issue.resolution ? <span className="text-[12px] text-slate-11">草稿</span> : null}
          </div>
        </form>
      )}
    </section>
  )
}
