import { create } from 'zustand'

export type Severity = '高风险' | '中风险' | '低风险'
export type MatchState = 'covered' | 'partial' | 'weak' | 'missing'

export type Issue = {
  id: string
  number: string
  title: string
  kind: string
  severity: Severity
  dimension: string
  dimensionLabel: string
  tenderPage: string
  responsePage: string
  tenderQuote: string
  responseQuote: string
  tenderTerms: string[]
  matchedTerms: string[]
  missingTerms: string[]
  finding: string
  suggestion: string
  clause: string
  confidence: number
  action: string
  owner: string
  deadline: string
  impact: string
  matchState: MatchState
  handled: boolean
  resolution: string
}

export type Dimension = {
  key: string
  label: string
  weight: number
  score: number | null
  covered: number
  total: number
  issues: number
  state: 'good' | 'attention' | 'risk' | 'not-applicable'
}

export type FileMeta = {
  fileName: string
  kind: string
  size: number
  pageCount: number
  charCount: number
  sample?: boolean
}

export type FilesMeta = {
  tender: FileMeta | null
  response: FileMeta | null
  sample?: boolean
}

export type RunSummary = {
  rules: number
  passed: number
  issues: number
  highRisk: number
  mediumRisk: number
  lowRisk: number
  tenderPages: number
  responsePages: number
  tenderChars: number
  responseChars: number
}

export type FilterKey = '全部' | '高风险' | '待处理' | '已处理'

type DocumentState = {
  issues: Issue[]
  dimensions: Dimension[]
  overall: number
  recommendation: string
  summary: RunSummary | null
  files: FilesMeta
  handledIds: string[]
  resolutionLog: Record<string, string>
  selectedId: string | null
  filter: FilterKey
  query: string
  dimension: string | null
  status: 'idle' | 'loading' | 'ready' | 'error'
  error: string
  toast: string
  setRun: (payload: Partial<Pick<DocumentState, 'issues' | 'dimensions' | 'overall' | 'recommendation' | 'summary' | 'files'>> & { handledIds?: string[]; resolutionLog?: Record<string, string> }) => void
  setSelected: (id: string) => void
  setFilter: (filter: FilterKey) => void
  setQuery: (query: string) => void
  setDimension: (key: string | null) => void
  setStatus: (status: DocumentState['status'], error?: string) => void
  applyIssue: (issue: Issue, handledIds: string[]) => void
  setHandled: (handledIds: string[], resolutionLog?: Record<string, string>) => void
  setToast: (message: string) => void
}

export const useDocumentStore = create<DocumentState>(set => ({
  issues: [],
  dimensions: [],
  overall: 0,
  recommendation: '待审核',
  summary: null,
  files: { tender: null, response: null, sample: true },
  handledIds: [],
  resolutionLog: {},
  selectedId: null,
  filter: '全部',
  query: '',
  dimension: null,
  status: 'idle',
  error: '',
  toast: '',
  setRun: payload => set(state => ({
    issues: payload.issues ?? state.issues,
    dimensions: payload.dimensions ?? state.dimensions,
    overall: payload.overall ?? state.overall,
    recommendation: payload.recommendation ?? state.recommendation,
    summary: payload.summary ?? state.summary,
    files: payload.files ?? state.files,
    handledIds: payload.handledIds ?? state.handledIds,
    resolutionLog: payload.resolutionLog ?? state.resolutionLog,
  })),
  setSelected: id => set({ selectedId: id }),
  setFilter: filter => set({ filter }),
  setQuery: query => set({ query }),
  setDimension: dimension => set({ dimension }),
  setStatus: (status, error = '') => set({ status, error }),
  applyIssue: (issue, handledIds) => set(state => ({
    issues: state.issues.map(item => item.id === issue.id ? issue : item),
    handledIds,
  })),
  setHandled: (handledIds, resolutionLog) => set(state => ({
    handledIds,
    resolutionLog: resolutionLog ?? state.resolutionLog,
  })),
  setToast: toast => set({ toast }),
}))
