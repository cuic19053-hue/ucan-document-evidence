import { ArrowRight, FileSearch } from 'lucide-react'
import { Button, Mono } from '../../components/ui'

type GalleryProps = {
  navigate: (path: string) => void
}

const highlights = [
  { value: '10', label: '核验条款' },
  { value: '6', label: '评分维度' },
  { value: '51', label: '示例综合分' },
]

/**
 * The landing page states what the tool does before it asks for a click. The
 * proof column carries the engine's own numbers rather than marketing claims,
 * so the page and the workbench speak with the same voice.
 */
export function Gallery({ navigate }: GalleryProps) {
  return (
    <main className="mx-auto w-full max-w-[1680px] px-5 pb-16 pt-8 lg:px-8">
      <section className="grid gap-10 border-b-[0.5px] border-slate-4 py-14 lg:grid-cols-[1fr_340px] lg:gap-16">
        <div className="max-w-[720px]">
          <p className="text-[12px] text-slate-9">UCAN 赛题 29</p>
          <h1 className="mt-3 text-[34px] font-semibold leading-[1.15] tracking-[-0.03em] text-slate-12">
            投标文件 AI 全量质检
          </h1>
          <p className="mt-4 max-w-[58ch] text-[13px] leading-relaxed text-slate-11">
            上传招标文件与投标响应文件，系统逐条比对招标要求与响应表述，
            给出可追溯到页码的评分、风险清单和人工处理留痕。
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Button variant="primary" size="lg" onClick={() => navigate('/document-evidence')}>
              <FileSearch size={14} strokeWidth={1.9} />
              进入标书评审工作台
            </Button>
            <span className="text-[12px] text-slate-9">支持 PDF、DOCX、DOC、TXT</span>
          </div>

          <dl className="mt-10 grid max-w-[460px] grid-cols-3 gap-6 border-t-[0.5px] border-slate-4 pt-5">
            {highlights.map(item => (
              <div key={item.label}>
                <dd className="tnum font-mono text-[22px] font-medium leading-none tracking-[-0.02em] text-slate-12">
                  {item.value}
                </dd>
                <dt className="mt-1.5 text-[12px] text-slate-9">{item.label}</dt>
              </div>
            ))}
          </dl>
        </div>

        <aside className="rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-white p-5">
          <p className="label-caps">评审链路</p>
          <ol className="mt-4 space-y-0">
            {[
              { step: '载入', detail: '锁定招标与响应两份文件' },
              { step: '比对', detail: '逐条建立证据与页码' },
              { step: '处理', detail: '人工复核并回写结论' },
              { step: '导出', detail: '生成质检报告 PDF' },
            ].map((item, index) => (
              <li key={item.step} className="flex gap-3 border-l-[0.5px] border-slate-4 pb-4 pl-4 last:pb-0">
                <div className="min-w-0">
                  <div className="flex items-baseline gap-2">
                    <Mono className="text-[12px] text-slate-8">{String(index + 1).padStart(2, '0')}</Mono>
                    <span className="text-[13px] font-medium text-slate-12">{item.step}</span>
                  </div>
                  <p className="mt-1 text-[12px] leading-relaxed text-slate-9">{item.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </aside>
      </section>

      <section className="py-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-[15px] font-semibold text-slate-12">评审维度</h2>
          <span className="text-[12px] text-slate-9">权重决定综合评分</span>
        </div>

        <div className="mt-5 grid gap-px overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-4 bg-slate-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: '需求响应完整性', weight: 30, detail: '服务范围、报价口径与条款覆盖' },
            { label: '技术方案', weight: 22, detail: '架构、实施步骤与异常处理' },
            { label: '人员资质', weight: 18, detail: '岗位配置与有效证明材料' },
            { label: '服务保障', weight: 12, detail: '响应时限与安全培训留痕' },
            { label: '交付验收', weight: 10, detail: '交付物清单与版本管理' },
            { label: '合规形式', weight: 8, detail: '资格证明、签章与装订要求' },
          ].map(dimension => (
            <article key={dimension.label} className="bg-white px-5 py-4">
              <div className="flex items-baseline justify-between gap-3">
                <h3 className="text-[13px] font-medium text-slate-12">{dimension.label}</h3>
                <Mono className="text-[12px] text-slate-9">{dimension.weight}%</Mono>
              </div>
              <p className="mt-1.5 text-[12px] leading-relaxed text-slate-9">{dimension.detail}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="flex flex-wrap items-center justify-between gap-4 border-t-[0.5px] border-slate-4 py-6">
        <p className="text-[13px] text-slate-11">系统给建议，人保留决定。</p>
        <button
          type="button"
          onClick={() => navigate('/document-evidence')}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-12 transition-colors duration-[250ms] ease-out hover:text-blue-11"
        >
          开始评审
          <ArrowRight size={14} strokeWidth={1.8} />
        </button>
      </section>
    </main>
  )
}
