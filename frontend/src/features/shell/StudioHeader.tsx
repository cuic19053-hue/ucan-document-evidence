import { ArrowLeft } from 'lucide-react'
import { Button } from '../../components/ui'

type StudioHeaderProps = {
  apiReady: boolean
  onHome: () => void
}

export function StudioHeader({ apiReady, onHome }: StudioHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b-[0.5px] border-slate-4 bg-slate-2/90 backdrop-blur-md">
      <div className="mx-auto flex h-13 w-full max-w-[1680px] items-center gap-4 px-5 py-3 lg:px-8">
        <button
          type="button"
          onClick={onHome}
          className="flex shrink-0 items-center gap-2 text-[13px] font-semibold text-slate-12 transition-colors duration-[250ms] ease-out hover:text-blue-11"
        >
          <span className="grid h-5 w-5 place-items-center rounded-[3px] bg-slate-12 text-[11px] font-semibold text-slate-1">文</span>
          文证引擎
        </button>

        <span aria-hidden="true" className="h-3 w-px shrink-0 bg-slate-5" />

        <div className="hidden min-w-0 items-center gap-2 text-[12px] sm:flex">
          <span className="shrink-0 text-slate-9">UCAN 赛题 29</span>
          <span aria-hidden="true" className="text-slate-7">/</span>
          <span className="truncate text-slate-11">投标文件 AI 全量质检</span>
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-4">
          <span className="flex items-center gap-1.5 text-[12px] text-slate-9">
            <i className={apiReady ? 'h-1.5 w-1.5 rounded-full bg-jade-9' : 'h-1.5 w-1.5 rounded-full bg-amber-9'} />
            {apiReady ? '评审服务已连接' : '评审服务未连接'}
          </span>
          <Button variant="secondary" size="sm" onClick={onHome}>
            <ArrowLeft size={12} strokeWidth={1.9} />
            返回展厅
          </Button>
        </div>
      </div>
    </header>
  )
}
