import { useEffect, useMemo, useState } from 'react'
import { apiDownload, apiGet, apiPost } from './api'
import { reportPortalProgress } from './portal'
import './document-workspace.css'

type IconName =
  | 'arrow'
  | 'archive'
  | 'check'
  | 'chevron'
  | 'close'
  | 'download'
  | 'file'
  | 'flag'
  | 'play'
  | 'search'
  | 'shield'
  | 'sliders'
  | 'spark'
  | 'target'
  | 'upload'

type Severity = '高风险' | '中风险' | '低风险'
type ReviewTab = '结论' | '招标原文' | '响应原文' | '处理建议'
type FilterKey = '全部' | '高风险' | '待处理' | '已处理'

type Issue = {
  id: string
  number: string
  title: string
  kind: string
  severity: Severity
  tenderPage: string
  responsePage: string
  tenderQuote: string
  responseQuote: string
  finding: string
  suggestion: string
  clause: string
  confidence: number
  action: string
  owner: string
  deadline: string
  impact: string
}

type ResponsePoint = {
  label: string
  covered: boolean
  note: string
}

type PageDetail = {
  requirementPoints: string[]
  responsePoints: ResponsePoint[]
}

const pageDetail: Record<string, PageDetail> = {
  'R-014': {
    requirementPoints: [
      '故障报修后 30 分钟内响应',
      '4 小时内完成远程初判',
      '重大故障 24 小时内恢复服务',
      '约定未达标的违约处理口径',
    ],
    responsePoints: [
      { label: '7×24 小时技术支持', covered: true, note: '已响应' },
      { label: '30 分钟响应承诺', covered: false, note: '未检出' },
      { label: '4 小时远程初判', covered: false, note: '未检出' },
      { label: '24 小时恢复服务', covered: false, note: '未检出' },
    ],
  },
  'R-021': {
    requirementPoints: [
      '项目经理 1 名',
      '网络工程师 2 名',
      '安全工程师 1 名',
      '全部人员提供有效资质证明',
    ],
    responsePoints: [
      { label: '项目经理 1 名', covered: true, note: '已响应' },
      { label: '网络工程师 2 名', covered: false, note: '少 1 名' },
      { label: '安全工程师 1 名', covered: false, note: '未检出' },
      { label: '资质证书编号', covered: false, note: '未检出' },
    ],
  },
  'R-009': {
    requirementPoints: [
      '项目启动后 10 个工作日内完成全员培训',
      '留存签到记录',
      '留存考试记录',
      '留存复训记录',
    ],
    responsePoints: [
      { label: '数据安全宣贯', covered: true, note: '已响应' },
      { label: '签到记录', covered: false, note: '未检出' },
      { label: '考试记录', covered: false, note: '未检出' },
      { label: '复训记录', covered: false, note: '未检出' },
    ],
  },
  'R-026': {
    requirementPoints: [
      '提交配置清单',
      '提交测试报告',
      '提交运维手册',
      '交付物标明版本号',
    ],
    responsePoints: [
      { label: '测试报告', covered: true, note: '已响应' },
      { label: '运维手册', covered: true, note: '已响应' },
      { label: '配置清单', covered: false, note: '未检出' },
      { label: '版本号与变更记录', covered: false, note: '未检出' },
    ],
  },
  'R-032': {
    requirementPoints: [
      '覆盖郑州主城区 12 个营业网点',
      '支持省内临时调度',
    ],
    responsePoints: [
      { label: '省内现场支持', covered: true, note: '已响应' },
      { label: '12 个网点清单', covered: false, note: '未检出' },
      { label: '临时调度联系人', covered: false, note: '未检出' },
    ],
  },
}

type ApiIssue = Partial<Issue> & {
  id: string
  handled?: boolean
  resolution?: string
}

const issueMeta: Record<string, Pick<Issue, 'action' | 'owner' | 'deadline' | 'impact'>> = {
  'R-014': {
    action: '补齐 30 分钟、4 小时、24 小时三项服务承诺',
    owner: '技术方案负责人',
    deadline: '提交前复核',
    impact: '量化口径缺失会直接影响技术评分，也会让后续 SLA 验收没有可执行基准。',
  },
  'R-021': {
    action: '补充 1 名网络工程师和 1 名安全工程师资质',
    owner: '项目交付负责人',
    deadline: '人员章节复核',
    impact: '人员配置与招标门槛不一致，可能在资格审查和履约阶段形成硬性风险。',
  },
  'R-009': {
    action: '建立签到、考试、复训三项留痕清单',
    owner: '安全管理负责人',
    deadline: '交付方案复核',
    impact: '培训动作缺少可核验材料，项目验收时无法证明安全管理要求已经闭环。',
  },
  'R-026': {
    action: '补齐配置清单、版本号、责任人与变更记录',
    owner: '交付文档负责人',
    deadline: '验收章节复核',
    impact: '交付物边界不清会增加验收争议，也会让后续运维接手缺少版本依据。',
  },
  'R-032': {
    action: '补充 12 个网点清单和临时调度联系人',
    owner: '现场服务负责人',
    deadline: '服务范围复核',
    impact: '服务范围表达过宽，现场调度与资源承诺容易在执行阶段出现歧义。',
  },
}

type DocumentRunPayload = {
  id?: string
  status?: 'reviewing' | 'scanning'
  progress?: number
  issues?: ApiIssue[]
  handledIds?: string[]
  resolutionLog?: Record<string, string>
}

type DocumentResolutionPayload = {
  issue?: ApiIssue
  handledIds?: string[]
  openCount?: number
}

type DocumentScanPayload = {
  status?: 'reviewing' | 'scanning'
  progress?: number
  issues?: ApiIssue[]
  handledIds?: string[]
  resolutionLog?: Record<string, string>
}

type DocumentReportPayload = {
  id: string
  status: 'ready'
  fileName: string
  downloadUrl: string
}

function normalizeIssue(item: ApiIssue): Issue {
  const meta = issueMeta[item.id] ?? {
    action: '打开原文证据，补充人工复核说明',
    owner: '项目复核人',
    deadline: '待定',
    impact: '请结合招标条款判断该问题对提交和验收的影响。',
  }
  return {
    id: item.id,
    number: item.number ?? item.id.replace(/\D/g, '').slice(-2).padStart(2, '0'),
    title: item.title ?? '待确认风险条款',
    kind: item.kind ?? '规则命中',
    severity: item.severity ?? '低风险',
    tenderPage: item.tenderPage ?? 'p.--',
    responsePage: item.responsePage ?? 'p.--',
    tenderQuote: item.tenderQuote ?? '未返回招标原文摘录。',
    responseQuote: item.responseQuote ?? '未返回响应原文摘录。',
    finding: item.finding ?? '接口未返回核验结论，请人工复核原文。',
    suggestion: item.suggestion ?? '请打开原文证据，补充人工处理说明。',
    clause: item.clause ?? '待定位条款',
    confidence: item.confidence ?? 0,
    action: item.action ?? meta.action,
    owner: item.owner ?? meta.owner,
    deadline: item.deadline ?? meta.deadline,
    impact: item.impact ?? meta.impact,
  }
}

const issues: Issue[] = [
  {
    id: 'R-014',
    number: '01',
    title: 'SLA 响应时限缺少量化承诺',
    kind: '关键条款缺失',
    severity: '高风险',
    tenderPage: 'p.14',
    responsePage: 'p.31',
    tenderQuote: '故障报修后 30 分钟内响应，4 小时内完成远程初判，重大故障 24 小时内恢复服务。',
    responseQuote: '我方提供 7×24 小时技术支持服务，及时响应客户故障报修需求。',
    finding: '响应文件保留了服务时间范围，却没有逐项承诺 30 分钟、4 小时和 24 小时三个可验收指标。',
    suggestion: '在服务承诺表中补充“30 分钟响应、4 小时远程初判、重大故障 24 小时恢复”并增加违约处理口径。',
    clause: '3.2.4 / 服务响应时限',
    confidence: 98,
    action: '补齐 30 分钟、4 小时、24 小时三项服务承诺',
    owner: '技术方案负责人',
    deadline: '提交前复核',
    impact: '量化口径缺失会直接影响技术评分，也会让后续 SLA 验收没有可执行基准。',
  },
  {
    id: 'R-021',
    number: '02',
    title: '项目团队配置与招标要求不一致',
    kind: '人员配置偏差',
    severity: '高风险',
    tenderPage: 'p.22',
    responsePage: 'p.48',
    tenderQuote: '项目组至少配置项目经理 1 名、网络工程师 2 名、安全工程师 1 名，均须提供有效资质。',
    responseQuote: '项目团队由项目经理 1 名、网络工程师 1 名及现场支持人员 2 名组成。',
    finding: '响应文件中网络工程师数量少 1 名，且未呈现安全工程师角色与资质证明。',
    suggestion: '补充 1 名网络工程师和 1 名安全工程师的履历页、证书编号及项目投入时间。',
    clause: '4.1.2 / 项目组织与人员',
    confidence: 96,
    action: '补充 1 名网络工程师和 1 名安全工程师资质',
    owner: '项目交付负责人',
    deadline: '人员章节复核',
    impact: '人员配置与招标门槛不一致，可能在资格审查和履约阶段形成硬性风险。',
  },
  {
    id: 'R-009',
    number: '03',
    title: '数据安全培训记录未形成闭环',
    kind: '证明材料不足',
    severity: '中风险',
    tenderPage: 'p.36',
    responsePage: 'p.67',
    tenderQuote: '中标方须在项目启动后 10 个工作日内完成全员数据安全培训并留存签到、考试及复训记录。',
    responseQuote: '项目启动阶段将组织数据安全宣贯，相关材料按项目管理要求归档。',
    finding: '当前响应描述了培训动作，但没有覆盖签到、考试、复训三个留痕项。',
    suggestion: '增加培训计划、签到模板、考试合格线和复训触发条件，明确材料归档责任人。',
    clause: '5.3.1 / 数据安全管理',
    confidence: 91,
    action: '建立签到、考试、复训三项留痕清单',
    owner: '安全管理负责人',
    deadline: '交付方案复核',
    impact: '培训动作缺少可核验材料，项目验收时无法证明安全管理要求已经闭环。',
  },
  {
    id: 'R-026',
    number: '04',
    title: '验收交付物目录缺少版本管理说明',
    kind: '交付边界模糊',
    severity: '中风险',
    tenderPage: 'p.41',
    responsePage: 'p.79',
    tenderQuote: '项目验收应提交配置清单、测试报告、运维手册和培训记录，所有交付物须标明版本号。',
    responseQuote: '项目结束后提交测试报告、运维手册等验收资料。',
    finding: '交付目录未覆盖配置清单和培训记录，也没有版本号与变更记录要求。',
    suggestion: '按招标文件建立交付物清单，增加版本号、提交时间、责任人和变更记录字段。',
    clause: '6.2 / 项目验收',
    confidence: 89,
    action: '补齐配置清单、版本号、责任人与变更记录',
    owner: '交付文档负责人',
    deadline: '验收章节复核',
    impact: '交付物边界不清会增加验收争议，也会让后续运维接手缺少版本依据。',
  },
  {
    id: 'R-032',
    number: '05',
    title: '驻场服务地点表述不完整',
    kind: '响应范围待确认',
    severity: '低风险',
    tenderPage: 'p.18',
    responsePage: 'p.38',
    tenderQuote: '服务范围覆盖郑州主城区 12 个营业网点，必要时支持省内临时调度。',
    responseQuote: '我方可提供省内现场支持服务，具体安排由双方协商确定。',
    finding: '响应方承诺了省内支持，但未明确 12 个网点覆盖范围和临时调度机制。',
    suggestion: '补充网点清单、驻场排班和临时调度联系人，避免服务边界在执行阶段产生歧义。',
    clause: '2.4 / 服务范围',
    confidence: 84,
    action: '补充 12 个网点清单和临时调度联系人',
    owner: '现场服务负责人',
    deadline: '服务范围复核',
    impact: '服务范围表达过宽，现场调度与资源承诺容易在执行阶段出现歧义。',
  },
]

const scanSteps = ['读取文件结构', '解析页码与目录', '匹配技术条款', '核对服务承诺', '生成风险证据']

function Icon({ name, size = 16, strokeWidth = 1.7 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const common = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true }
  const paths: Record<IconName, React.ReactNode> = {
    arrow: <><path d="M5 12h13" /><path d="m13 6 6 6-6 6" /></>,
    archive: <><path d="M4 7h16v13H4z" /><path d="M3 4h18v3H3zM9 11h6" /></>,
    check: <path d="m5 12.5 4.1 4L19 7" />,
    chevron: <path d="m8 10 4 4 4-4" />,
    close: <><path d="m6 6 12 12M18 6 6 18" /></>,
    download: <><path d="M12 4v10M8 11l4 4 4-4M5 20h14" /></>,
    file: <><path d="M6 3.5h8l4 4v13H6z" /><path d="M14 3.5v4h4M9 12h6M9 16h6" /></>,
    flag: <><path d="M5 20V4" /><path d="M5 5c4-3 7 3 14 0v9c-7 3-10-3-14 0" /></>,
    play: <path d="m9 5 10 7-10 7V5Z" />,
    search: <><circle cx="10.8" cy="10.8" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
    shield: <><path d="M12 3.2 19 6v5.2c0 4.7-3 8.1-7 9.6-4-1.5-7-4.9-7-9.6V6z" /><path d="m9 12 2 2 4-4" /></>,
    sliders: <><path d="M4 7h16M4 17h16" /><circle cx="9" cy="7" r="2" /><circle cx="15" cy="17" r="2" /></>,
    spark: <><path d="m12 3 1.4 5.6L19 10l-5.6 1.4L12 17l-1.4-5.6L5 10l5.6-1.4z" /><path d="m19 16 .6 2.4L22 19l-2.4.6L19 22l-.6-2.4L16 19l2.4-.6z" /></>,
    target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
    upload: <><path d="M12 15V5M8 9l4-4 4 4M5 20h14" /></>,
  }
  return <svg {...common}>{paths[name]}</svg>
}

function ActionButton({ children, onClick, kind = 'primary', icon, disabled = false }: { children: React.ReactNode; onClick?: () => void; kind?: 'primary' | 'secondary' | 'ghost' | 'soft'; icon?: IconName; disabled?: boolean }) {
  return <button className={`dwv2-button dwv2-button-${kind}`} onClick={onClick} disabled={disabled}>{children}{icon && <Icon name={icon} size={15} />}</button>
}

function SeverityBadge({ severity }: { severity: Severity }) {
  return <span className={`dwv2-severity dwv2-severity-${severity === '高风险' ? 'high' : severity === '中风险' ? 'medium' : 'low'}`}><i />{severity}</span>
}

function FileCard({ type, name, pages, hash, tone }: { type: string; name: string; pages: string; hash: string; tone: 'red' | 'blue' }) {
  return <div className={`dwv2-file-card dwv2-file-${tone}`}>
    <div className="dwv2-file-icon"><Icon name="file" size={21} /></div>
    <div className="dwv2-file-main"><span>{type}</span><strong>{name}</strong><small>{pages} · {hash}</small></div>
    <span className="dwv2-file-state"><Icon name="check" size={13} />已载入</span>
  </div>
}

function Metric({ label, value, note, tone = 'neutral' }: { label: string; value: string; note: string; tone?: 'neutral' | 'red' | 'amber' | 'green' }) {
  return <div className={`dwv2-metric dwv2-metric-${tone}`}><span>{label}</span><strong>{value}</strong><small>{note}</small></div>
}

function RiskRow({ issue, selected, handled, onSelect }: { issue: Issue; selected: boolean; handled: boolean; onSelect: () => void }) {
  return <button className={`dwv2-risk-row ${selected ? 'is-selected' : ''} ${handled ? 'is-handled' : ''}`} onClick={onSelect}>
    <span className="dwv2-risk-index">{issue.number}</span>
    <span className="dwv2-risk-copy"><strong>{issue.title}</strong><small>{issue.kind}<span>{issue.tenderPage} ↔ {issue.responsePage}</span></small><em>{issue.action}</em></span>
    <SeverityBadge severity={issue.severity} />
    <span className="dwv2-risk-arrow"><Icon name={handled ? 'check' : 'arrow'} size={14} /></span>
  </button>
}

function DocumentPage({ issue, side, emphasized, onFocus }: { issue: Issue; side: 'tender' | 'response'; emphasized: boolean; onFocus: () => void }) {
  const isTender = side === 'tender'
  const page = isTender ? issue.tenderPage : issue.responsePage
  const quote = isTender ? issue.tenderQuote : issue.responseQuote
  const missing = issue.id === 'R-014' && !isTender
  const detail = pageDetail[issue.id]
  const checklist = isTender
    ? detail?.requirementPoints.map(item => ({ label: item, covered: true, note: '招标要求' })) ?? []
    : detail?.responsePoints ?? []
  return <article className={`dwv2-page dwv2-page-${side} ${emphasized ? 'is-emphasized' : ''}`} role="button" tabIndex={0} aria-label={`打开${isTender ? '招标要求' : '投标响应'}原文证据`} onClick={onFocus} onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') onFocus() }}>
    <header className="dwv2-page-head"><div><span>{isTender ? '招标要求' : '投标响应'}</span><strong>{isTender ? '原始条款' : '响应内容'}</strong></div><b>{page} / {isTender ? '48' : '86'}</b></header>
    <div className="dwv2-page-body">
      <div className="dwv2-page-meta"><span>技术服务项目 · {issue.clause}</span><span>页码定位 {page}</span></div>
      <div className="dwv2-paper-rule" />
      <p className="dwv2-paper-title">{isTender ? '三、服务要求' : '五、服务实施方案'}</p>
      <div className="dwv2-paper-lines"><i /><i /><i /></div>
      <div className={`dwv2-highlight ${missing ? 'is-missing' : ''}`}><span>{missing ? '未检出对应响应' : 'AI 定位片段'}</span><p>{missing ? '在投标响应文件中未发现对应的量化承诺。' : quote}</p><em>{missing ? '需补充' : '匹配度 ' + issue.confidence + '%'}</em></div>
      <div className="dwv2-page-checklist">
        <span className="dwv2-page-checklist-head">{isTender ? '招标要求拆解' : '响应覆盖核对'}</span>
        {checklist.map(item => <div key={item.label} className={item.covered ? 'is-covered' : 'is-missing'}><i>{item.covered ? '✓' : '!'}</i><span>{item.label}</span><em>{item.note}</em></div>)}
      </div>
      <dl className="dwv2-page-facts">
        <div><dt>定位条款</dt><dd>{issue.clause}</dd></div>
        <div><dt>风险类型</dt><dd>{issue.kind}</dd></div>
        <div><dt>{isTender ? '基准文件' : '待交付文件'}</dt><dd>{isTender ? '政企网络技术服务项目_招标文件.pdf' : '政企网络技术服务项目_响应文件.pdf'}</dd></div>
      </dl>
      <div className="dwv2-paper-lines dwv2-paper-lines-bottom"><i /><i /><i /></div>
      <footer className="dwv2-page-foot"><span>{isTender ? '招标文件' : '投标响应文件'} · 保密</span><b>{page}</b></footer>
    </div>
  </article>
}

function DocumentWorkspaceV2() {
  const [issueData, setIssueData] = useState<Issue[]>(issues)
  const [selectedId, setSelectedId] = useState('R-014')
  const [filter, setFilter] = useState<FilterKey>('全部')
  const [riskQuery, setRiskQuery] = useState('')
  const [activeTab, setActiveTab] = useState<ReviewTab>('结论')
  const [handledIds, setHandledIds] = useState<string[]>(['R-032'])
  const [resolutionNote, setResolutionNote] = useState('')
  const [resolutionSaved, setResolutionSaved] = useState(false)
  const [resolutionSaving, setResolutionSaving] = useState(false)
  const [statusSaving, setStatusSaving] = useState(false)
  const [scanState, setScanState] = useState<'reviewing' | 'scanning'>('reviewing')
  const [scanProgress, setScanProgress] = useState(100)
  const [reportOpen, setReportOpen] = useState(false)
  const [reportReady, setReportReady] = useState(false)
  const [reportError, setReportError] = useState('')
  const [reportGenerating, setReportGenerating] = useState(false)
  const [reportDownloadUrl, setReportDownloadUrl] = useState('')
  const [reportFileName, setReportFileName] = useState('DOC-QA-04-质检报告.pdf')
  const [evidenceFocus, setEvidenceFocus] = useState<'tender' | 'response' | 'both'>('both')
  const [evidenceOpen, setEvidenceOpen] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [resolutionLog, setResolutionLog] = useState<Record<string, string>>({ 'R-032': '已完成上一轮服务范围复核，补充网点覆盖边界。' })
  const [apiLoading, setApiLoading] = useState(true)
  const [apiError, setApiError] = useState('')

  useEffect(() => {
    if (!reportOpen && !evidenceOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      if (reportOpen && !reportGenerating) setReportOpen(false)
      if (evidenceOpen) setEvidenceOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [evidenceOpen, reportGenerating, reportOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'k') return
      event.preventDefault()
      document.querySelector<HTMLInputElement>('.dwv2-risk-search input')?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const notify = (message: string) => {
    setFeedback(message)
    window.setTimeout(() => setFeedback(''), 2600)
  }

  useEffect(() => {
    let active = true

    const loadRun = async () => {
      setApiLoading(true)
      try {
        const payload = await apiGet<DocumentRunPayload>('/api/document-qa/runs/run-04')
        if (!active) return
        const nextIssues = payload.issues?.map(normalizeIssue) ?? issues
        const nextHandledIds = payload.handledIds ?? payload.issues?.filter(issue => issue.handled).map(issue => issue.id) ?? []
        const nextResolutionLog = payload.resolutionLog ?? Object.fromEntries((payload.issues ?? []).filter(issue => issue.resolution).map(issue => [issue.id, issue.resolution as string]))
        setIssueData(nextIssues)
        setHandledIds(nextHandledIds)
        setResolutionLog(nextResolutionLog)
        const nextOpenIssue = nextIssues.find(issue => !nextHandledIds.includes(issue.id)) ?? nextIssues[0]
        if (nextOpenIssue) {
          setSelectedId(nextOpenIssue.id)
          setResolutionNote(nextResolutionLog[nextOpenIssue.id] ?? '')
        }
        setScanProgress(payload.progress ?? 100)
        setScanState(payload.status === 'scanning' || (payload.progress ?? 100) < 100 ? 'scanning' : 'reviewing')
        setApiError('')
      } catch (error) {
        if (!active) return
        setApiError(error instanceof Error ? error.message : '文证 API 暂不可用')
        notify('文证 API 暂不可用，已切换到本地固定数据。')
      } finally {
        if (active) setApiLoading(false)
      }
    }

    void loadRun()
    return () => { active = false }
  }, [])

  const visibleIssues = useMemo(() => {
    const normalizedQuery = riskQuery.trim().toLowerCase()
    const rank: Record<Severity, number> = { '高风险': 0, '中风险': 1, '低风险': 2 }
    return issueData.filter(issue => {
      if (filter === '高风险' && issue.severity !== '高风险') return false
      if (filter === '待处理' && handledIds.includes(issue.id)) return false
      if (filter === '已处理' && !handledIds.includes(issue.id)) return false
      if (!normalizedQuery) return true
      return [issue.id, issue.title, issue.kind, issue.clause, issue.action].some(value => value.toLowerCase().includes(normalizedQuery))
    }).sort((left, right) => {
      const handledDelta = Number(handledIds.includes(left.id)) - Number(handledIds.includes(right.id))
      if (handledDelta !== 0) return handledDelta
      const severityDelta = rank[left.severity] - rank[right.severity]
      return severityDelta !== 0 ? severityDelta : right.confidence - left.confidence
    })
  }, [issueData, filter, handledIds, riskQuery])
  const selectedIssue = visibleIssues.find(issue => issue.id === selectedId) ?? visibleIssues[0] ?? issueData[0] ?? issues[0]
  const hasVisibleSelection = visibleIssues.length > 0
  useEffect(() => {
    if (visibleIssues.length > 0 && !visibleIssues.some(issue => issue.id === selectedId)) {
      setSelectedId(visibleIssues[0].id)
      setResolutionNote(resolutionLog[visibleIssues[0].id] ?? '')
      setResolutionSaved(false)
    }
  }, [resolutionLog, selectedId, visibleIssues])
  const openCount = issueData.filter(issue => !handledIds.includes(issue.id)).length
  const handled = handledIds.includes(selectedIssue.id)
  const traceStage = reportReady ? 5 : handled ? 4 : resolutionSaved ? 3 : 2
  const readiness = issueData.length === 0 ? 100 : Math.min(100, Math.round(58 + (handledIds.length / issueData.length) * 42))
  const gateStatus = openCount === 0 ? '可提交' : openCount <= 2 ? '需复核' : '风险拦截'
  const gateTone = gateStatus === '可提交' ? 'green' : gateStatus === '需复核' ? 'amber' : 'red'
  const highRiskCount = issueData.filter(issue => issue.severity === '高风险').length
  const mediumRiskCount = issueData.filter(issue => issue.severity === '中风险').length
  const lowRiskCount = issueData.filter(issue => issue.severity === '低风险').length

  const focusNextRisk = () => {
    const rank: Record<Severity, number> = { '高风险': 0, '中风险': 1, '低风险': 2 }
    const nextIssue = issueData
      .filter(issue => !handledIds.includes(issue.id))
      .sort((left, right) => rank[left.severity] - rank[right.severity])[0]
    if (!nextIssue) {
      notify('当前没有待闭环风险，项目已经可以提交。')
      return
    }
    setFilter('全部')
    selectIssue(nextIssue)
    window.setTimeout(() => document.querySelector('.dwv2-workbench')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40)
    notify(`已打开下一条待闭环风险：${nextIssue.id}。`)
  }

  const selectNextVisibleIssue = () => {
    if (visibleIssues.length < 2) {
      notify('当前筛选下只有一条风险。')
      return
    }
    const currentIndex = visibleIssues.findIndex(issue => issue.id === selectedIssue.id)
    const nextIssue = visibleIssues[(currentIndex + 1) % visibleIssues.length]
    selectIssue(nextIssue)
  }

  const adoptSuggestedAction = () => {
    setActiveTab('处理建议')
    setEvidenceFocus('both')
    setResolutionNote(`已按建议执行：${selectedIssue.action}。请复核相关页码并重新提交全量质检。`)
    setResolutionSaved(false)
    notify('建议动作已带入处理记录，请确认后保存。')
  }

  const runScan = async () => {
    if (scanState === 'scanning') return
    setScanState('scanning')
    setScanProgress(8)
    setReportReady(false)
    setReportError('')
    reportPortalProgress('document', 1)
    notify('全量质检已启动，正在重新建立证据链。')
    let scanPayload: DocumentScanPayload | undefined
    try {
      scanPayload = await apiPost<DocumentScanPayload>('/api/document-qa/runs/run-04/scan')
      setApiError('')
    } catch (error) {
      setApiError(error instanceof Error ? error.message : '文证扫描 API 暂不可用')
      notify('质检 API 暂不可用，正在使用本地扫描流程完成演示。')
    }
    const checkpoints = [22, 39, 57, 76, 91, 100]
    checkpoints.forEach((progress, index) => {
      window.setTimeout(() => {
        setScanProgress(progress)
        if (progress === 100) {
          setScanState('reviewing')
          if (scanPayload?.issues) {
            const nextIssues = scanPayload.issues.map(normalizeIssue)
            const nextHandledIds = scanPayload.handledIds ?? []
            const nextResolutionLog = scanPayload.resolutionLog ?? {}
            setIssueData(nextIssues)
            setHandledIds(nextHandledIds)
            setResolutionLog(nextResolutionLog)
            const nextOpenIssue = nextIssues.find(issue => !nextHandledIds.includes(issue.id)) ?? nextIssues[0]
            if (nextOpenIssue) {
              setSelectedId(nextOpenIssue.id)
              setResolutionNote(nextResolutionLog[nextOpenIssue.id] ?? '')
            }
          }
          notify(scanPayload ? '全量质检完成，风险证据已从 API 更新。' : '全量质检完成，风险证据已使用本地降级结果更新。')
        }
      }, 240 * (index + 1))
    })
  }

  const selectIssue = (issue: Issue) => {
    setSelectedId(issue.id)
    setActiveTab('结论')
    setResolutionSaved(false)
    setEvidenceFocus('both')
    setResolutionNote(resolutionLog[issue.id] ?? '')
    reportPortalProgress('document', 1)
  }

  const openReviewTab = (tab: ReviewTab) => {
    setActiveTab(tab)
    setEvidenceFocus(tab === '招标原文' ? 'tender' : tab === '响应原文' ? 'response' : 'both')
    reportPortalProgress('document', tab === '处理建议' ? 2 : 1)
  }

  const openEvidence = (tab: '招标原文' | '响应原文') => {
    openReviewTab(tab)
    setEvidenceOpen(true)
    reportPortalProgress('document', 1)
  }

  useEffect(() => {
    const handlePortalAction = (event: Event) => {
      const detail = (event as CustomEvent<{ work?: string }>).detail
      if (detail?.work !== 'document') return
      setFilter('高风险')
      setSelectedId('R-014')
      setActiveTab('结论')
      setEvidenceFocus('both')
      reportPortalProgress('document', 1)
      notify('小通已打开高风险条款，页码证据正在对照。')
    }
    window.addEventListener('portal-assistant-action', handlePortalAction)
    return () => window.removeEventListener('portal-assistant-action', handlePortalAction)
  }, [])

  useEffect(() => {
    const handlePortalStep = (event: Event) => {
      const detail = (event as CustomEvent<{ work?: string; step?: number }>).detail
      if (detail?.work !== 'document' || typeof detail.step !== 'number') return
      const scrollTo = (selector: string) => window.setTimeout(() => document.querySelector(selector)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 40)
      if (detail.step === 0) {
        reportPortalProgress('document', 0)
        scrollTo('.dwv2-sourcebar')
        notify('已进入载入阶段，当前双份文件版本已锁定。')
      }
      if (detail.step === 1) {
        setFilter('全部')
        setActiveTab('结论')
        setEvidenceFocus('both')
        reportPortalProgress('document', 1)
        scrollTo('.dwv2-workbench')
        notify('已进入比对阶段，风险队列与页码证据已联动。')
      }
      if (detail.step === 2) {
        setActiveTab('处理建议')
        setEvidenceFocus('both')
        reportPortalProgress('document', 2)
        scrollTo('.dwv2-evidence-desk')
        notify('已进入处理阶段，请留下人工复核说明。')
      }
      if (detail.step === 3) {
        void exportReport()
        reportPortalProgress('document', 3)
        notify('已进入导出阶段，正在生成项目质检报告。')
      }
    }
    window.addEventListener('portal-workflow-step', handlePortalStep)
    return () => window.removeEventListener('portal-workflow-step', handlePortalStep)
  }, [])

  const saveResolution = async () => {
    if (resolutionSaving) return
    const note = resolutionNote.trim() || '已完成差异复核，修订后重新提交质检。'
    setResolutionSaving(true)
    reportPortalProgress('document', 2)
    try {
      const payload = await apiPost<DocumentResolutionPayload>(`/api/document-qa/issues/${encodeURIComponent(selectedIssue.id)}/resolution`, { note })
      setApiError('')
      setResolutionNote(note)
      setResolutionLog(current => ({ ...current, [selectedIssue.id]: note }))
      setHandledIds(current => payload.handledIds ?? (current.includes(selectedIssue.id) ? current : [...current, selectedIssue.id]))
      if (payload.issue) {
        const nextIssue = normalizeIssue(payload.issue)
        setIssueData(current => current.map(issue => issue.id === nextIssue.id ? nextIssue : issue))
      }
      setResolutionSaved(true)
      notify(`处理记录已同步到 API，${selectedIssue.id} 已更新。`)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : '文证处理 API 暂不可用')
      setResolutionNote(note)
      setResolutionLog(current => ({ ...current, [selectedIssue.id]: note }))
      setHandledIds(current => current.includes(selectedIssue.id) ? current : [...current, selectedIssue.id])
      setResolutionSaved(true)
      notify(`API 写入失败，${selectedIssue.id} 已保存到本地演示会话。`)
    } finally {
      setResolutionSaving(false)
    }
  }

  const toggleHandled = async () => {
    if (statusSaving) return
    const nextHandled = !handled
    setStatusSaving(true)
    try {
      const payload = await apiPost<DocumentResolutionPayload>(`/api/document-qa/issues/${encodeURIComponent(selectedIssue.id)}/status`, { handled: nextHandled })
      setApiError('')
      setHandledIds(payload.handledIds ?? [])
      if (payload.issue) {
        const nextIssue = normalizeIssue(payload.issue)
        setIssueData(current => current.map(issue => issue.id === nextIssue.id ? nextIssue : issue))
      }
      setResolutionSaved(false)
      notify(nextHandled ? `${selectedIssue.id} 已由 API 标记为已处理。` : `${selectedIssue.id} 已恢复待处理，状态已回写 API。`)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : '文证状态 API 暂不可用')
      notify(`${selectedIssue.id} 状态同步失败，请重试。`)
    } finally {
      setStatusSaving(false)
    }
  }

  const exportReport = async () => {
    if (reportGenerating) return
    setReportGenerating(true)
    setReportReady(false)
    setReportError('')
    setReportDownloadUrl('')
    reportPortalProgress('document', 3)
    try {
      const report = await apiPost<DocumentReportPayload>('/api/document-qa/runs/run-04/report')
      setApiError('')
      setReportDownloadUrl(report.downloadUrl)
      setReportFileName(report.fileName)
      setReportReady(true)
      setReportOpen(true)
      reportPortalProgress('document', 3)
      try {
        const file = await apiDownload(report.downloadUrl)
        const url = URL.createObjectURL(file.blob)
        const anchor = document.createElement('a')
        anchor.href = url
        anchor.download = file.filename || report.fileName
        document.body.append(anchor)
        anchor.click()
        window.setTimeout(() => {
          anchor.remove()
          URL.revokeObjectURL(url)
        }, 10000)
        notify(`PDF 已下载：${file.filename || report.fileName}`)
      } catch (error) {
        setApiError(error instanceof Error ? error.message : 'PDF 下载 API 暂不可用')
        setReportError('报告已生成，但 PDF 下载失败。请稍后重试下载。')
        notify('报告已生成，但 PDF 下载失败，可在弹窗中重试。')
      }
    } catch (error) {
      setApiError(error instanceof Error ? error.message : '文证报告 API 暂不可用')
      setReportReady(false)
      setReportError('报告生成失败，当前没有可下载文件。')
      setReportOpen(true)
      reportPortalProgress('document', 3)
      notify('报告生成失败，请检查 API 连接后重试。')
    } finally {
      setReportGenerating(false)
    }
  }

  const downloadReport = async () => {
    if (!reportDownloadUrl || reportGenerating) return
    setReportGenerating(true)
    try {
      const file = await apiDownload(reportDownloadUrl)
      const url = URL.createObjectURL(file.blob)
      const anchor = document.createElement('a')
      anchor.href = url
      anchor.download = file.filename || reportFileName
      document.body.append(anchor)
      anchor.click()
      window.setTimeout(() => {
        anchor.remove()
        URL.revokeObjectURL(url)
      }, 10000)
      notify(`PDF 已下载：${file.filename || reportFileName}`)
    } catch (error) {
      setApiError(error instanceof Error ? error.message : 'PDF 下载 API 暂不可用')
      setReportError('PDF 下载失败，请检查 API 连接后重试。')
      notify('PDF 下载失败，请检查 API 连接后重试。')
    } finally {
      setReportGenerating(false)
    }
  }

  const filterItems: Array<{ key: FilterKey; label: string; count: number }> = [
    { key: '全部', label: '全部问题', count: issueData.length },
    { key: '高风险', label: '高风险', count: issueData.filter(issue => issue.severity === '高风险').length },
    { key: '待处理', label: '待处理', count: openCount },
    { key: '已处理', label: '已处理', count: handledIds.length },
  ]

  return <div className="document-workspace-v2">
    <main className="dwv2-main">
      <section className="dwv2-titlebar">
        <div className="dwv2-title-copy"><div className="dwv2-hero-index"><b>29</b><span>投标文件 AI 全量质检</span></div><h1>省级通信网络技术服务项目</h1><div className="dwv2-context-line"><span className={`dwv2-live ${apiError ? 'is-error' : ''}`}><i />{apiLoading ? 'API 同步中' : apiError ? 'API 失败 · 本地会话' : '业务运行中'}</span><span>UCAN 赛题 29</span><span>文件版本 04</span></div></div>
        <div className="dwv2-title-readout"><div className="dwv2-gate-head"><span>提交闸门</span><b className={`dwv2-gate-badge is-${gateTone}`}>{gateStatus}</b></div><div className="dwv2-readiness"><b>{readiness}%</b><span>交付准备度</span><i><em style={{ width: `${readiness}%` }} /></i></div><small>{openCount > 0 ? `还有 ${openCount} 条风险需要责任人闭环` : '全部风险已完成复核，可生成提交版报告'}</small><button className="dwv2-focus-button" type="button" onClick={focusNextRisk}>{openCount > 0 ? '打开最高优先级风险' : '查看完整证据链'} <Icon name="arrow" size={13} /></button></div>
      </section>

      <section className="dwv2-sourcebar">
        <FileCard type="招标要求 / 基准文件" name="政企网络技术服务项目_招标文件.pdf" pages="48 页" hash="12.8 MB" tone="red" />
        <div className="dwv2-compare-mark"><span>对照</span><Icon name="arrow" size={20} /></div>
        <FileCard type="投标响应 / 待交付文件" name="政企网络技术服务项目_响应文件.pdf" pages="86 页" hash="24.3 MB" tone="blue" />
        <div className="dwv2-source-actions"><button className="dwv2-icon-button" title="文件版本已锁定" aria-label="文件版本已锁定" onClick={() => notify('文件版本已锁定，当前演示将沿用这组对照材料。')}><Icon name="sliders" size={17} /></button><ActionButton onClick={runScan} kind="primary" icon="spark" disabled={scanState === 'scanning'}>{scanState === 'scanning' ? `正在质检 ${scanProgress}%` : '重新运行全量质检'}</ActionButton></div>
      </section>

      <section className="dwv2-metrics">
        <Metric label="文件状态" value={scanState === 'scanning' ? `${scanProgress}%` : '双份已锁定'} note={scanState === 'scanning' ? '规则引擎正在核验' : '版本 04 · 15:38 运行'} tone="green" />
        <Metric label="核验条款" value="24 / 24" note="技术与服务条款" />
        <Metric label="风险命中" value={String(issueData.length).padStart(2, '0')} note={`${highRiskCount} 高 · ${mediumRiskCount} 中 · ${lowRiskCount} 低`} tone="red" />
        <Metric label="交付准备度" value={`${readiness}%`} note={`${handledIds.length} / ${issueData.length} 条已闭环`} tone="green" />
        <Metric label="提交闸门" value={gateStatus} note={openCount > 0 ? `${openCount} 条待责任人确认` : '证据链已闭环'} tone={gateTone === 'red' ? 'red' : 'amber'} />
      </section>

      <section className="dwv2-evidence-trace" aria-label="证据链进度">
        <div className="dwv2-trace-head"><div><span className="dwv2-section-label">EVIDENCE TRACE / 证据链</span><strong>从原文定位到复核留痕</strong></div><span className={`dwv2-trace-state ${traceStage >= 4 ? 'is-ready' : ''}`}>{traceStage >= 4 ? '人工动作已进入链路' : '当前停在页码对照'}</span></div>
        <div className="dwv2-trace-track">{[
          ['文件锁定', '版本 04 · 已载入'],
          ['页码定位', `${selectedIssue.tenderPage} ↔ ${selectedIssue.responsePage}`],
          ['条款比对', selectedIssue.clause],
          ['人工留痕', handled ? '已处理' : '等待确认'],
          ['报告导出', reportReady ? 'PDF 已准备' : '等待复核'],
        ].map(([label, detail], index) => {
          const step = index + 1
          const state = reportReady || step < traceStage ? 'is-done' : step === traceStage ? 'is-active' : ''
          return <div key={label} className={`dwv2-trace-step ${state}`}><span>{String(step).padStart(2, '0')}</span><div><strong>{label}</strong><small>{detail}</small></div>{step < 5 && <i />}</div>
        })}</div>
      </section>

      <section className="dwv2-workbench">
        <aside className="dwv2-risk-rail">
          <header className="dwv2-rail-head"><div><span className="dwv2-section-label">01 / 风险队列</span><h2>先处理会拦截提交的项</h2><small className="dwv2-rail-subtitle">选择一条风险查看页码证据</small></div><span className="dwv2-rail-count">{openCount}<small>待闭环</small></span></header>
          <div className="dwv2-filter-list">{filterItems.map(item => <button key={item.key} className={filter === item.key ? 'is-active' : ''} onClick={() => setFilter(item.key)}><span>{item.label}</span><b>{item.count}</b></button>)}</div>
          <label className="dwv2-risk-search"><Icon name="search" size={15} /><input value={riskQuery} onChange={event => setRiskQuery(event.target.value)} placeholder="搜索风险、条款或动作" aria-label="搜索风险、条款或动作" /><kbd>⌘ K</kbd></label>
          <div className="dwv2-risk-list">{visibleIssues.map(issue => <RiskRow key={issue.id} issue={issue} selected={issue.id === selectedIssue.id} handled={handledIds.includes(issue.id)} onSelect={() => selectIssue(issue)} />)}{visibleIssues.length === 0 && <div className="dwv2-empty"><strong>没有匹配的风险</strong><span>调整关键词或筛选条件后继续。</span><button type="button" onClick={() => { setFilter('全部'); setRiskQuery('') }}>清除筛选</button></div>}</div>
          <footer className="dwv2-rail-foot"><span><i className="dwv2-dot dwv2-dot-red" />高风险优先</span><span><i className="dwv2-dot dwv2-dot-green" />保留人工确认</span></footer>
        </aside>

        <section className="dwv2-compare-stage">
          {!hasVisibleSelection ? <div className="dwv2-empty dwv2-empty-stage"><Icon name="search" size={20} /><strong>当前筛选没有证据</strong><span>返回全部问题后再查看页码对照。</span><button onClick={() => setFilter('全部')}>返回全部问题</button></div> : scanState === 'scanning' ? <div className="dwv2-scanning"><div className="dwv2-scan-orbit"><span /><span /><span /></div><span className="dwv2-section-label">LIVE CHECK / 质检中</span><h3>正在逐页建立证据链</h3><p>解析文档结构，匹配条款和响应内容。</p><div className="dwv2-scan-progress"><b style={{ width: `${scanProgress}%` }} /></div><div className="dwv2-scan-steps">{scanSteps.map((step, index) => <span key={step} className={scanProgress >= (index + 1) * 18 ? 'is-done' : ''}><i>{scanProgress >= (index + 1) * 18 ? <Icon name="check" size={11} /> : String(index + 1).padStart(2, '0')}</i>{step}</span>)}</div></div> : <>
            <div className="dwv2-page-pair"><DocumentPage issue={selectedIssue} side="tender" emphasized={evidenceFocus === 'tender' || evidenceFocus === 'both'} onFocus={() => openEvidence('招标原文')} /><div className="dwv2-diff-gutter"><span>差异</span><i /><b>{selectedIssue.confidence}%</b><small>匹配<br />置信度</small></div><DocumentPage issue={selectedIssue} side="response" emphasized={evidenceFocus === 'response' || evidenceFocus === 'both'} onFocus={() => openEvidence('响应原文')} /></div>
            <footer className="dwv2-stage-foot"><span><i className="dwv2-foot-mark" />当前定位 <b>{selectedIssue.clause}</b></span><span className="dwv2-sync-badge"><Icon name="check" size={11} />处理台已同步</span><span>按页码追踪 · 原文保留 · 版本 04</span></footer>
          </>}
        </section>

        <aside className="dwv2-evidence-desk">
          <header className="dwv2-desk-head"><div><span className="dwv2-section-label">03 / 处理台</span><h2>风险判定</h2></div>{hasVisibleSelection && <div className="dwv2-desk-head-actions"><SeverityBadge severity={selectedIssue.severity} /><button className="dwv2-next-risk" type="button" onClick={selectNextVisibleIssue}>下一条 <Icon name="arrow" size={12} /></button></div>}</header>
          {!hasVisibleSelection ? <div className="dwv2-empty dwv2-empty-desk"><Icon name="shield" size={20} /><strong>当前筛选没有问题</strong><span>处理台已锁定，避免操作不可见的旧问题。</span><button onClick={() => setFilter('全部')}>返回全部问题</button></div> : <>
          <div className="dwv2-issue-title"><span>{selectedIssue.id} · {selectedIssue.kind}</span><h3>{selectedIssue.title}</h3><p>AI 置信度 <b>{selectedIssue.confidence}%</b><i />规则命中 <b>{selectedIssue.clause}</b></p><div className="dwv2-issue-route"><span>招标 {selectedIssue.tenderPage}</span><i>↔</i><span>响应 {selectedIssue.responsePage}</span></div></div>
          <div className="dwv2-tabs">{(['结论', '招标原文', '响应原文', '处理建议'] as ReviewTab[]).map(tab => <button key={tab} className={activeTab === tab ? 'is-active' : ''} onClick={() => openReviewTab(tab)}>{tab}</button>)}</div>
          <div className="dwv2-desk-content">
            {activeTab === '结论' && <><span className="dwv2-content-label">核验结论</span><p>{selectedIssue.finding}</p><div className="dwv2-proof-row"><span>招标要求</span><b>{selectedIssue.tenderPage}</b><span>投标响应</span><b>{selectedIssue.responsePage}</b></div><span className="dwv2-content-label">风险影响</span><p className="dwv2-impact">{selectedIssue.impact}</p></>}
            {activeTab === '招标原文' && <><span className="dwv2-content-label">原文摘录 · {selectedIssue.tenderPage}</span><blockquote>{selectedIssue.tenderQuote}</blockquote><span className="dwv2-content-label">定位条款</span><p>{selectedIssue.clause}</p></>}
            {activeTab === '响应原文' && <><span className="dwv2-content-label">原文摘录 · {selectedIssue.responsePage}</span><blockquote className={selectedIssue.id === 'R-014' ? 'is-warning' : ''}>{selectedIssue.responseQuote}</blockquote><span className="dwv2-content-label">AI 比对</span><p>{selectedIssue.id === 'R-014' ? '未找到三个量化时限的逐项响应。' : '已找到相近表述，建议人工确认覆盖范围。'}</p></>}
            {activeTab === '处理建议' && <><span className="dwv2-content-label">建议动作</span><p>{selectedIssue.suggestion}</p><div className="dwv2-checklist"><span><i><Icon name="check" size={11} /></i>定位责任章节</span><span><i><Icon name="check" size={11} /></i>补充量化口径</span><span><i><Icon name="check" size={11} /></i>回跑全量质检</span></div></>}
          </div>
          <div className="dwv2-action-plan"><div className="dwv2-action-plan-head"><span>下一步业务动作</span><b>{handled ? '已进入留痕' : '建议先闭环'}</b></div><strong>{selectedIssue.action}</strong><div className="dwv2-action-plan-meta"><span>责任席位 <b>{selectedIssue.owner}</b></span><span>复核节点 <b>{selectedIssue.deadline}</b></span></div><button type="button" onClick={adoptSuggestedAction} disabled={handled}>带入处理记录 <Icon name="arrow" size={12} /></button></div>
          <div className="dwv2-resolution"><div className="dwv2-resolution-head"><span>问题处理</span>{handled && <b><Icon name="check" size={12} />已处理 · 留痕保留</b>}</div><textarea value={resolutionNote} onChange={event => setResolutionNote(event.target.value)} placeholder="写入处理说明，留给项目复核人…" aria-label="处理说明" name="resolution-note" autoComplete="off" disabled={handled || resolutionSaving || statusSaving} /><div className="dwv2-resolution-actions">{handled ? <ActionButton onClick={() => void toggleHandled()} kind="ghost" disabled={statusSaving}>{statusSaving ? '正在回写状态…' : '恢复待处理'}</ActionButton> : <ActionButton onClick={saveResolution} kind="primary" icon="check" disabled={resolutionSaving || statusSaving}>{resolutionSaving ? '正在同步处理记录…' : '保存处理记录'}</ActionButton>}{(resolutionSaved || (handled && Boolean(resolutionLog[selectedIssue.id]))) && <span className="dwv2-saved"><Icon name="check" size={12} />已写入本次质检</span>}</div></div>
          <footer className="dwv2-desk-foot"><span>人工复核保留在本地演示会话</span><button onClick={() => void exportReport()} disabled={reportGenerating}><Icon name="download" size={14} />{reportGenerating ? '报告生成中' : '导出质检报告'}</button></footer>
          </>}
        </aside>
      </section>
    </main>

    <footer className="dwv2-footer"><span><i />文件已加密载入 · 证据链完整性 99.2%</span><span>提交闸门 {gateStatus} · 自动判定只提供建议</span><button onClick={() => void exportReport()} disabled={reportGenerating}>{reportGenerating ? '报告生成中' : reportReady ? '报告已准备' : reportError ? '重新生成报告' : '生成项目报告'} <Icon name="arrow" size={13} /></button></footer>

    {reportOpen && <div className="dwv2-modal-backdrop" role="presentation" onClick={() => setReportOpen(false)}><section className="dwv2-report-modal" role="dialog" aria-modal="true" aria-label="质检报告" onClick={event => event.stopPropagation()}><header><div><span className="dwv2-section-label">REPORT / DOC-QA-04</span><h2>{reportError ? '质检报告生成失败' : '质检报告已准备'}</h2></div><button className="dwv2-close" onClick={() => setReportOpen(false)} aria-label="关闭"><Icon name="close" size={17} /></button></header>{reportError && <div className="dwv2-report-error" role="alert"><Icon name="shield" size={16} />{reportError}</div>}<div className="dwv2-report-summary"><div><span>项目</span><strong>省级通信网络技术服务项目</strong></div><div><span>核验范围</span><strong>24 条技术与服务条款</strong></div><div><span>风险状态</span><strong className="dwv2-report-risk">{openCount} 条待处理 / {handledIds.length} 条已处理</strong></div><div><span>交付准备度</span><strong>{readiness}% · {gateStatus}</strong></div></div><div className="dwv2-report-bars"><div><span>高风险</span><i><b style={{ width: `${issueData.length ? (highRiskCount / issueData.length) * 100 : 0}%` }} /></i><strong>{String(highRiskCount).padStart(2, '0')}</strong></div><div><span>中风险</span><i><b style={{ width: `${issueData.length ? (mediumRiskCount / issueData.length) * 100 : 0}%`, background: '#c58a35' }} /></i><strong>{String(mediumRiskCount).padStart(2, '0')}</strong></div><div><span>低风险</span><i><b style={{ width: `${issueData.length ? (lowRiskCount / issueData.length) * 100 : 0}%`, background: '#4c9171' }} /></i><strong>{String(lowRiskCount).padStart(2, '0')}</strong></div></div><div className="dwv2-report-note"><Icon name="shield" size={17} /><span>报告包含逐条页码证据、原文摘录、风险分级和处理记录，适合进入投标复核流程。</span></div>{reportError ? <ActionButton kind="primary" icon="spark" onClick={() => void exportReport()} disabled={reportGenerating}>{reportGenerating ? '正在重新生成…' : '重新生成报告'}</ActionButton> : <ActionButton kind="primary" icon="download" onClick={() => void downloadReport()} disabled={!reportDownloadUrl || reportGenerating}>{reportGenerating ? '正在下载 PDF…' : '下载 PDF'}</ActionButton>}{reportReady && <small className="dwv2-report-ready"><Icon name="check" size={13} />已生成 {reportFileName}</small>}</section></div>}
    {evidenceOpen && <div className="dwv2-evidence-modal-backdrop" role="presentation" onClick={() => setEvidenceOpen(false)}><section className="dwv2-evidence-modal" role="dialog" aria-modal="true" aria-label="放大证据" onClick={event => event.stopPropagation()}><header><div><span className="dwv2-section-label">EVIDENCE LINK / {selectedIssue.id}</span><h2>页码证据联动</h2><p>{selectedIssue.clause} · {selectedIssue.tenderPage} ↔ {selectedIssue.responsePage}</p></div><button className="dwv2-close" onClick={() => setEvidenceOpen(false)} aria-label="关闭"><Icon name="close" size={17} /></button></header><div className="dwv2-evidence-modal-grid"><article className="dwv2-evidence-modal-side dwv2-evidence-modal-tender"><span>招标要求 · {selectedIssue.tenderPage}</span><blockquote>{selectedIssue.tenderQuote}</blockquote><small>原始条款作为核验基准</small></article><article className="dwv2-evidence-modal-side dwv2-evidence-modal-response"><span>投标响应 · {selectedIssue.responsePage}</span><blockquote>{selectedIssue.responseQuote}</blockquote><small>{selectedIssue.id === 'R-014' ? '未检出完整量化承诺' : '已找到相近表述，保留人工确认'}</small></article></div><footer><span><Icon name="target" size={14} />证据已同步到右侧处理台</span><button onClick={() => { setEvidenceOpen(false); openReviewTab('处理建议') }}>查看处理建议 <Icon name="arrow" size={13} /></button></footer></section></div>}
    {feedback && <div className="dwv2-feedback" role="status" aria-live="polite"><Icon name="check" size={14} />{feedback}</div>}
  </div>
}

export default DocumentWorkspaceV2
