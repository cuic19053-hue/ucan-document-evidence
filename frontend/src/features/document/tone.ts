import type { MatchState, Severity } from '../../store/document-store'

export type Tone = 'neutral' | 'red' | 'amber' | 'jade' | 'blue'

export const severityTone: Record<Severity, Tone> = {
  '高风险': 'red',
  '中风险': 'amber',
  '低风险': 'blue',
}

export const matchStateTone: Record<MatchState, Tone> = {
  covered: 'jade',
  partial: 'amber',
  weak: 'amber',
  missing: 'red',
}

export const matchStateLabel: Record<MatchState, string> = {
  covered: '已响应',
  partial: '部分响应',
  weak: '响应偏弱',
  missing: '未检出',
}

export const dimensionTone = (state: string): Tone => {
  if (state === 'good') return 'jade'
  if (state === 'attention') return 'amber'
  if (state === 'risk') return 'red'
  return 'neutral'
}

export const recommendationTone = (value: string): Tone => {
  if (value === '可提交') return 'jade'
  if (value === '需复核') return 'amber'
  if (value === '风险拦截') return 'red'
  return 'neutral'
}

export function formatBytes(bytes: number) {
  if (!bytes) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const exponent = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)))
  const value = bytes / 1024 ** exponent
  return `${value.toFixed(value >= 10 || exponent === 0 ? 0 : 1)} ${units[exponent]}`
}

export function formatCount(value: number) {
  return value.toLocaleString('zh-CN')
}
