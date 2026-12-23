import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/ui'

type StudioHeaderProps = {
  apiReady: boolean | null
  isWorkbench: boolean
  onHome: () => void
}

export function StudioHeader({ apiReady, isWorkbench, onHome }: StudioHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b-[0.5px] border-slate-6 bg-white">
      <div className="mx-auto flex h-13 w-full max-w-[1280px] items-center gap-2 px-5 sm:gap-4 sm:px-8">
        <span className="flex shrink-0 items-center gap-2 text-[13px] font-semibold text-slate-12">
          <span className="grid h-5 w-5 place-items-center rounded-[3px] bg-red-11 text-[12px] font-semibold text-slate-1">评</span>
          AI 标书全量质检工作台
        </span>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-4">
          <span className="flex items-center gap-1.5 text-[12px] text-slate-11" role="status">
            <i aria-hidden="true" className={`size-1.5 rounded-full ${apiReady === null ? 'bg-slate-8' : apiReady ? 'bg-jade-9' : 'bg-amber-9'}`} />
            {apiReady === null ? '正在连接' : apiReady ? '服务已连接' : '服务未连接'}
          </span>
          {isWorkbench ? (
            <Button type="button" variant="secondary" size="sm" onClick={onHome}>
              <ArrowLeft size={12} strokeWidth={1.9} aria-hidden="true" />
              返回首页
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  )
}
