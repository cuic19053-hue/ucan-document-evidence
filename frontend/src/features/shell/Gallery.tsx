import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowRight, Check, ChevronDown, FileText, Maximize2, X } from 'lucide-react'
import { AnimatePresence, motion, useReducedMotion } from 'motion/react'
import { Badge, Button, Mono } from '../../components/ui'

type Example = {
  key: string
  label: string
  weight: number
  score: number
  checks: string
  tender: string
  response: string
  finding: string
}

type Preview = {
  key: string
  label: string
  fileLabel: string
  page: number
  image: string
  pdf: string
  excerpt: string
}

const examples: Example[] = [
  { key: 'coverage', label: '需求响应完整性', weight: 30, score: 42, checks: '服务范围、报价口径与条款覆盖', tender: '投标报价须列明分项单价、税率、报价包含项及不包含项说明。', response: '报价明细详见商务标部分，费用构成按年度列示。', finding: '到商务标核对分项单价、税率和费用范围。' },
  { key: 'technical', label: '技术方案', weight: 22, score: 44, checks: '总体架构、实施步骤与异常处理', tender: '技术方案须说明总体架构、实施步骤、关键技术与异常处理机制。', response: '技术方案基于现网网络与设备实际情况设计，涵盖平台建设与业务协同两部分。', finding: '补充实施步骤、交付节点和异常处理方案。' },
  { key: 'qualification', label: '人员资质', weight: 18, score: 54, checks: '岗位配置、人数与有效证明材料', tender: '项目组至少配置项目经理 1 名、网络工程师 2 名、安全工程师 1 名，均须提供有效资质证明。', response: '项目团队由项目经理 1 名、网络工程师 1 名及现场支持人员 2 名组成。', finding: '网络工程师人数少 1 名，需确认安全工程师配置。' },
  { key: 'service', label: '服务保障', weight: 12, score: 21, checks: '响应时限、违约责任与安全培训', tender: '故障报修后 30 分钟内响应，4 小时内完成远程初判，重大故障 24 小时内恢复服务。', response: '我方提供 7×24 小时技术支持服务，及时响应客户故障报修需求。', finding: '补充响应、初判与恢复的具体时限。' },
  { key: 'delivery', label: '交付验收', weight: 10, score: 98, checks: '交付物清单、版本与验收方式', tender: '项目验收应提交配置清单、测试报告、运维手册和培训记录，所有交付物须标明版本号。', response: '项目结束后提交测试报告、运维手册等验收资料。', finding: '核对配置清单、培训记录及交付物版本号。' },
  { key: 'compliance', label: '合规形式', weight: 8, score: 87, checks: '资格证明、签章与密封递交', tender: '投标文件须逐页加盖公章或加盖骑缝章，正本一份，副本四份，密封递交。', response: '投标文件正本一份、副本四份，逐页加盖公章，装订成册后密封递交。', finding: '份数一致，递交前复核实物的签章和密封。' },
]

const previews: Preview[] = [
  { key: 'tender-cover', label: '招标文件封面', fileLabel: '招标文件', page: 1, image: '/previews/tender-cover.png', pdf: '/previews/tender-cover.pdf', excerpt: '省级通信网络技术服务项目' },
  { key: 'tender-service', label: '采购需求', fileLabel: '招标文件', page: 31, image: '/previews/tender-service.png', pdf: '/previews/tender-service.pdf', excerpt: '30 分钟内响应，4 小时内完成远程初判，重大故障 24 小时内恢复服务。' },
  { key: 'response-cover', label: '投标文件封面', fileLabel: '投标响应文件', page: 1, image: '/previews/response-cover.png', pdf: '/previews/response-cover.pdf', excerpt: '省级通信网络技术服务项目投标响应' },
  { key: 'response-service', label: '服务保障', fileLabel: '投标响应文件', page: 20, image: '/previews/response-service.png', pdf: '/previews/response-service.pdf', excerpt: '我方提供 7×24 小时技术支持服务，及时响应客户故障报修需求。' },
]

function PreviewDialog({ preview, onClose }: { preview: Preview; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const reducedMotion = useReducedMotion()
  useLayoutEffect(() => { if (!ref.current?.open) ref.current?.showModal() }, [])

  return (
    <dialog ref={ref} aria-labelledby="preview-title" onClose={onClose} className="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[880px] overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-7 bg-slate-2 text-slate-12 backdrop:bg-slate-12/45">
      <motion.div initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }}>
        <header className="flex items-center justify-between gap-3 border-b-[0.5px] border-slate-6 bg-white px-4 py-3">
          <div className="min-w-0">
            <h2 id="preview-title" className="truncate text-[15px] font-semibold">{preview.label}</h2>
            <p className="mt-0.5 text-[12px] text-slate-11">{preview.fileLabel}，第 {preview.page} 页</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <Button asChild size="sm"><a href={preview.pdf} target="_blank" rel="noreferrer">打开 PDF</a></Button>
            <Button autoFocus type="button" variant="ghost" size="sm" aria-label="关闭页面预览" onClick={() => ref.current?.close()}><X size={16} aria-hidden="true" /></Button>
          </div>
        </header>
        <div className="max-h-[calc(100dvh-6rem)] overflow-auto p-4 sm:p-6">
          <img src={preview.image} alt={`${preview.fileLabel}，${preview.label}`} className="mx-auto block h-auto w-full max-w-[680px] border-[0.5px] border-slate-5" />
        </div>
      </motion.div>
    </dialog>
  )
}

export function Gallery({ workbenchPath, navigate }: { workbenchPath: string; navigate: (path: string) => void }) {
  const [activeKey, setActiveKey] = useState('service')
  const [previewKey, setPreviewKey] = useState('tender-service')
  const [expanded, setExpanded] = useState<Preview | null>(null)
  const reducedMotion = useReducedMotion()
  const preview = previews.find(item => item.key === previewKey) ?? previews[1]

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 pt-7 pb-12 sm:px-6 lg:px-8 lg:pt-9">
      <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
        <div className="min-w-0">
          <p className="text-[12px] font-medium text-red-11">UCAN 赛题 29</p>
          <h1 id="gallery-title" className="mt-1.5 text-[30px] leading-tight font-semibold tracking-tight text-slate-12 sm:text-[34px]">AI 标书全量质检工作台</h1>
          <p className="mt-3 text-[13px] leading-6 text-slate-11">上传招标文件与投标响应文件，核查条款覆盖、响应偏差与合规风险。</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-[12px] text-slate-11">PDF、Word、TXT、Markdown</span>
          <Button asChild variant="primary" size="lg" className="h-10 gap-3 bg-red-11 px-4 hover:bg-red-10 focus-visible:outline-red-9">
            <a href={workbenchPath} onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
              event.preventDefault()
              navigate(workbenchPath)
            }}>
              开始质检 <ArrowRight size={15} aria-hidden="true" />
            </a>
          </Button>
        </div>
      </header>

      <section aria-labelledby="documents-title" className="mt-7 grid overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 bg-white sm:grid-cols-2">
        <h2 id="documents-title" className="sr-only">待质检文件</h2>
        {previews.filter(item => item.key.endsWith('cover')).map(item => (
          <div key={item.key} className="flex min-w-0 items-center gap-3 border-slate-6 px-4 py-3 last:border-t-[0.5px] sm:last:border-t-0 sm:last:border-l-[0.5px]">
            <span className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-control)] bg-slate-3 text-slate-11"><FileText size={17} aria-hidden="true" /></span>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 text-[13px] font-semibold">{item.fileLabel}<Badge>示例</Badge></div>
              <p className="mt-0.5 truncate text-[12px] text-slate-11">省级通信网络技术服务项目</p>
            </div>
            <Button type="button" variant="ghost" size="sm" onClick={() => setPreviewKey(item.key)} aria-pressed={previewKey === item.key}>查看封面</Button>
          </div>
        ))}
      </section>

      <section aria-labelledby="preview-heading" className="mt-4 overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 bg-white">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b-[0.5px] border-slate-6 px-4 py-3 sm:px-5">
          <div className="flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1">
            <h2 id="preview-heading" className="text-[15px] font-semibold">标书样例</h2>
            <p aria-live="polite" className="text-[12px] text-slate-11">{preview.fileLabel}，第 {preview.page} 页</p>
          </div>
          <Button type="button" size="sm" onClick={() => setExpanded(preview)}><Maximize2 size={13} aria-hidden="true" /> 放大预览</Button>
        </header>
        <div className="grid lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 bg-slate-3 px-5 py-5 sm:px-8 lg:min-h-[404px]">
            <button type="button" aria-label={`放大${preview.label}`} onClick={() => setExpanded(preview)} className="group mx-auto block w-full max-w-[560px] text-left focus-visible:outline-blue-9">
              <motion.img key={preview.key} src={preview.image} alt={`${preview.fileLabel}，${preview.label}`} initial={reducedMotion ? false : { opacity: 0.6 }} animate={{ opacity: 1 }} transition={{ duration: 0.25, ease: 'easeOut' }} className="mx-auto block h-auto w-full max-w-[368px] border-[0.5px] border-slate-5 transition-opacity duration-[250ms] ease-out group-hover:opacity-95" />
            </button>
            <div className="mx-auto mt-3 flex max-w-[560px] items-center justify-between gap-3 text-[12px] text-slate-11">
              <span className="truncate">{preview.label}</span>
              <Mono>{String(preview.page).padStart(2, '0')}</Mono>
            </div>
          </div>
          <div className="border-t-[0.5px] border-slate-6 p-4 lg:border-t-0 lg:border-l-[0.5px]">
            <h3 className="text-[13px] font-semibold">选择页面</h3>
            <div className="mt-3 grid grid-cols-2 gap-2 lg:grid-cols-1">
              {previews.map(item => (
                <button key={item.key} type="button" aria-pressed={previewKey === item.key} onClick={() => setPreviewKey(item.key)} className="flex min-w-0 items-center gap-2 rounded-[var(--radius-control)] border-[0.5px] border-slate-6 bg-white p-2 text-left transition-colors duration-[250ms] ease-out hover:bg-slate-2 aria-pressed:border-red-7 aria-pressed:bg-red-2">
                  <img src={item.image} alt="" className="shrink-0 border-[0.5px] border-slate-5 object-cover object-top" style={{ width: '34px', height: '46px' }} />
                  <span className="min-w-0"><span className="block truncate text-[12px] font-medium">{item.label}</span><span className="mt-0.5 block text-[12px] text-slate-11">第 {item.page} 页</span></span>
                </button>
              ))}
            </div>
            <p className="mt-4 border-t-[0.5px] border-slate-5 pt-3 text-[12px] leading-6 text-slate-11">{preview.excerpt}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="dimensions-title" className="mt-7">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="dimensions-title" className="text-[15px] font-semibold">多维质检</h2>
          <span className="text-[12px] text-slate-11">展开维度查看核验内容</span>
        </div>
        <div className="mt-3 overflow-hidden rounded-[var(--radius-panel)] border-[0.5px] border-slate-6 bg-white">
          {examples.map(item => {
            const active = item.key === activeKey
            return (
              <article key={item.key} className="border-b-[0.5px] border-slate-5 last:border-b-0">
                <button type="button" aria-expanded={active} aria-controls={`dimension-${item.key}`} onClick={() => {
                  setActiveKey(active ? '' : item.key)
                  setPreviewKey(item.key === 'service' ? 'tender-service' : 'tender-cover')
                }} className="grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 px-4 py-3 text-left transition-colors duration-[250ms] ease-out hover:bg-slate-2 sm:grid-cols-[180px_minmax(0,1fr)_auto] sm:px-5">
                  <span className="flex items-center gap-2 text-[13px] font-semibold"><ChevronDown size={14} className={`shrink-0 text-slate-11 transition-transform duration-[250ms] ease-out ${active ? 'rotate-180 text-red-11' : ''}`} aria-hidden="true" />{item.label}</span>
                  <span className="hidden text-[12px] text-slate-11 sm:block">{item.checks}</span>
                  <span className="flex items-baseline gap-3"><Mono className={`text-[15px] font-semibold ${item.score < 60 ? 'text-red-11' : 'text-jade-11'}`}>{item.score}</Mono><Mono className="text-[12px] text-slate-11">权重 {item.weight}%</Mono></span>
                </button>
                <AnimatePresence initial={false}>
                  {active ? (
                    <motion.div id={`dimension-${item.key}`} initial={reducedMotion ? false : { height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.25, ease: 'easeOut' }} className="overflow-hidden">
                      <div className="border-t-[0.5px] border-slate-5 bg-slate-1 px-4 py-4 sm:px-5">
                        <div className="grid gap-4 lg:grid-cols-2">
                          <figure className="min-w-0"><figcaption className="text-[12px] font-semibold">招标要求</figcaption><blockquote className="mt-2 text-[13px] leading-6">{item.tender}</blockquote></figure>
                          <figure className="min-w-0 border-t-[0.5px] border-slate-5 pt-4 lg:border-t-0 lg:border-l-[0.5px] lg:pl-4 lg:pt-0"><figcaption className="text-[12px] font-semibold">投标响应</figcaption><blockquote className="mt-2 text-[13px] leading-6">{item.response}</blockquote></figure>
                        </div>
                        <div className="mt-4 flex items-start gap-2 border-t-[0.5px] border-slate-5 pt-3 text-[13px] text-red-11"><Check size={14} className="mt-1 shrink-0" aria-hidden="true" /><p><strong className="mr-2 font-semibold">复核要点</strong>{item.finding}</p></div>
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </article>
            )
          })}
        </div>
      </section>
      {expanded ? <PreviewDialog preview={expanded} onClose={() => setExpanded(null)} /> : null}
    </div>
  )
}
