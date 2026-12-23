import { useState } from 'react'
import { ArrowUpRight, ClipboardCheck, FileText } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Button, Mono } from '../../components/ui'

type Excerpt = {
  clause: string
  before?: string
  highlight: string
  after?: string
}

type Example = {
  key: string
  label: string
  weight: number
  tender: Excerpt
  response: Excerpt
  finding: string
}

const examples: Example[] = [
  {
    key: 'coverage',
    label: '需求响应完整性',
    weight: 30,
    tender: { clause: '2.3', before: '投标报价须列明', highlight: '分项单价、税率、报价包含项及不包含项说明', after: '。' },
    response: { clause: '7.2', before: '报价明细详见商务标部分，', highlight: '费用构成按年度列示', after: '。' },
    finding: '到商务标核对分项单价、税率和费用范围。',
  },
  {
    key: 'technical',
    label: '技术方案',
    weight: 22,
    tender: { clause: '3.2.1', before: '技术方案须说明总体架构、', highlight: '实施步骤、关键技术与异常处理机制', after: '。' },
    response: { clause: '3.2', before: '技术方案基于现网网络与设备实际情况设计，涵盖', highlight: '平台建设与业务协同', after: '两部分。' },
    finding: '该段描述了建设范围，需核对实施步骤和异常处理方案。',
  },
  {
    key: 'qualification',
    label: '人员资质',
    weight: 18,
    tender: { clause: '3.3', before: '项目组至少配置项目经理 1 名、', highlight: '网络工程师 2 名、安全工程师 1 名', after: '，均须提供有效资质证明。' },
    response: { clause: '5.1', before: '项目团队由项目经理 1 名、', highlight: '网络工程师 1 名及现场支持人员 2 名', after: '组成。' },
    finding: '网络工程师人数少 1 名，需确认安全工程师配置。',
  },
  {
    key: 'service',
    label: '服务保障',
    weight: 12,
    tender: { clause: '3.4', before: '故障报修后 ', highlight: '30 分钟内响应', after: '，4 小时内完成远程初判，重大故障 24 小时内恢复服务。' },
    response: { clause: '4.1', before: '我方提供 7×24 小时技术支持服务，', highlight: '及时响应', after: '客户故障报修需求。' },
    finding: '补充响应、初判与恢复的具体时限。',
  },
  {
    key: 'delivery',
    label: '交付验收',
    weight: 10,
    tender: { clause: '3.6', before: '项目验收应提交配置清单、测试报告、运维手册和培训记录，', highlight: '所有交付物须标明版本号', after: '。' },
    response: { clause: '8.1', before: '项目结束后提交', highlight: '测试报告、运维手册', after: '等验收资料。' },
    finding: '核对配置清单、培训记录及交付物版本号。',
  },
  {
    key: 'compliance',
    label: '合规形式',
    weight: 8,
    tender: { clause: '2.1.5', before: '投标文件须逐页加盖公章或加盖骑缝章，', highlight: '正本一份，副本四份，密封递交', after: '。' },
    response: { clause: '2.4', before: '投标文件', highlight: '正本一份、副本四份，逐页加盖公章', after: '，装订成册后密封递交。' },
    finding: '份数一致，递交前复核实物的签章和密封。',
  },
]

function DocumentLeaf({ title, excerpt, response = false }: { title: string; excerpt: Excerpt; response?: boolean }) {
  return (
    <figure className="flex min-w-0 flex-col bg-white">
      <figcaption className="flex items-center justify-between gap-4 px-5 py-3.5">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold">
          <FileText size={14} className={response ? 'text-slate-11' : 'text-red-11'} aria-hidden="true" />
          {title}
        </span>
        <Mono className="text-[12px] text-slate-11">{excerpt.clause}</Mono>
      </figcaption>
      <blockquote className="grow border-t-[0.5px] border-slate-5 px-5 py-5 text-[13px] leading-[1.9] [overflow-wrap:anywhere]">
        {excerpt.before}
        <mark className={response ? 'bg-amber-3 text-amber-12' : 'bg-red-3 text-red-12'}>{excerpt.highlight}</mark>
        {excerpt.after}
      </blockquote>
    </figure>
  )
}

export function Gallery({ workbenchPath, navigate }: { workbenchPath: string; navigate: (path: string) => void }) {
  const [example, setExample] = useState(examples[3])
  const reducedMotion = useReducedMotion()

  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 pt-8 pb-10 sm:px-8 sm:pt-10 lg:pt-12">
      <div className="grid overflow-hidden rounded-[var(--radius-panel)] bg-white lg:grid-cols-[300px_minmax(0,1fr)]">
        <header className="flex flex-col items-start bg-red-11 px-6 py-7 text-red-2 sm:px-8 sm:py-8 lg:px-7">
          <p className="text-[12px] font-medium">UCAN 赛题 29</p>
          <h1 id="gallery-title" className="mt-5 text-[22px] leading-[1.5] font-semibold tracking-[-0.025em] sm:text-[24px]">
            一站式多维 AI 标书评审工作台
          </h1>
          <p className="mt-4 max-w-[34ch] text-[13px] leading-7">
            上传招标文件与投标响应文件，核查条款覆盖、响应偏差与合规风险。
          </p>
          <Button asChild variant="primary" size="lg" className="mt-7 h-11 w-full justify-between border-[0.5px] border-red-2 bg-red-2 px-4 text-red-12 hover:border-white hover:bg-white focus-visible:outline-white sm:w-auto sm:gap-10 lg:w-full">
            <a href={workbenchPath} onClick={event => {
              if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
              event.preventDefault()
              navigate(workbenchPath)
            }}>
              开始质检
              <ArrowUpRight size={16} aria-hidden="true" />
            </a>
          </Button>
          <p className="mt-3 text-[12px]">PDF、Word、TXT、Markdown</p>
        </header>

        <motion.section
          id="gallery-preview"
          aria-labelledby="example-title"
          initial={reducedMotion ? false : { opacity: 0.88 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="flex min-w-0 flex-col border-[0.5px] border-slate-6 border-t-0 bg-white lg:border-l-0 lg:border-t-[0.5px]"
        >
          <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b-[0.5px] border-slate-6 px-5 py-4">
            <h2 id="example-title" className="text-[15px] font-semibold">条款对照</h2>
            <p aria-live="polite" className="text-[12px] text-slate-11">{example.label} <Mono>{example.weight}%</Mono></p>
          </header>
          <motion.div
            key={example.key}
            initial={reducedMotion ? false : { opacity: 0.55 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            className="flex grow flex-col"
          >
            <div className="grid grow gap-[0.5px] bg-slate-6 sm:grid-cols-2">
              <DocumentLeaf title="招标要求" excerpt={example.tender} />
              <DocumentLeaf title="投标响应" excerpt={example.response} response />
            </div>
            <div className="flex items-start gap-2.5 border-t-[0.5px] border-slate-6 bg-red-2 px-5 py-4">
              <ClipboardCheck size={15} className="mt-0.5 shrink-0 text-red-11" aria-hidden="true" />
              <p className="text-[13px] leading-relaxed text-red-12">
                <strong className="mr-2 font-semibold">复核要点</strong>
                {example.finding}
              </p>
            </div>
          </motion.div>
        </motion.section>
      </div>

      <section aria-labelledby="dimensions-title" className="mt-9 lg:mt-10">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="dimensions-title" className="text-[13px] font-semibold">评分维度</h2>
          <span className="text-[12px] text-slate-11">选择维度查看条款示例</span>
        </div>
        <ul aria-label="选择示例维度" className="mt-4 grid list-none grid-cols-2 border-t-[0.5px] border-l-[0.5px] border-slate-5 sm:grid-cols-3 lg:grid-cols-6">
          {examples.map(item => (
            <li key={item.key} className="min-w-0">
              <Button
                type="button"
                size="md"
                variant="ghost"
                aria-controls="gallery-preview"
                aria-pressed={example.key === item.key}
                onClick={() => setExample(item)}
                className="min-h-[72px] w-full flex-col items-start justify-between gap-2 rounded-none border-r-[0.5px] border-b-[0.5px] border-slate-5 bg-white px-3 py-3 text-left whitespace-normal focus-visible:z-10 focus-visible:outline-red-9 aria-pressed:bg-red-3 aria-pressed:text-red-12"
              >
                <span className="text-[12px] leading-5">{item.label}</span>
                <Mono className="text-[12px] font-normal leading-none text-slate-11">{item.weight}%</Mono>
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
