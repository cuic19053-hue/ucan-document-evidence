/**
 * Rule-based tender document review.
 *
 * Every rule states what the tender requires, which keywords satisfy it, and
 * how a missing or weak response is reported. The engine reports what it can
 * prove from the uploaded text. It does not claim semantic understanding.
 */

export const DIMENSIONS = [
  { key: 'coverage', label: '需求响应完整性', weight: 30 },
  { key: 'technical', label: '技术方案', weight: 22 },
  { key: 'qualification', label: '人员资质', weight: 18 },
  { key: 'service', label: '服务保障', weight: 12 },
  { key: 'delivery', label: '交付验收', weight: 10 },
  { key: 'compliance', label: '合规形式', weight: 8 },
]

const SEVERITY_RANK = { '高风险': 0, '中风险': 1, '低风险': 2 }

export const RULES = [
  {
    id: 'RV-01',
    dimension: 'service',
    title: '服务响应时限缺少可验收的量化承诺',
    kind: '关键条款缺失',
    severity: '高风险',
    weight: 18,
    owner: '技术方案负责人',
    deadline: '提交前复核',
    requirement: '故障报修后 30 分钟内响应，4 小时内完成远程初判，重大故障 24 小时内恢复服务。',
    clause: '服务响应时限',
    signals: ['30分钟', '30 分钟', '30分钟内', '四小时', '4小时', '4 小时', '二十四小时', '24小时', '24 小时'],
    strong: ['30 分钟内响应', '4 小时内完成远程初判', '24 小时内恢复'],
    partial: ['分钟内响应', '小时内', '24 小时'],
    keywords: ['响应时限', '故障报修', '恢复服务', '远程初判', '服务承诺', 'SLA'],
    finding: '响应文件缺少可验收的时限承诺，只保留了笼统的服务可用性表述。',
    suggestion: '在服务承诺表中逐项写明响应时限、初判时限和恢复时限，并补充未达标时的处理口径。',
    impact: '时限口径缺失会直接影响技术评分，后续验收也缺少可执行基准。',
  },
  {
    id: 'RV-02',
    dimension: 'qualification',
    title: '项目团队配置与招标要求不一致',
    kind: '人员配置偏差',
    severity: '高风险',
    weight: 18,
    owner: '项目交付负责人',
    deadline: '人员章节复核',
    requirement: '项目组至少配置项目经理 1 名、网络工程师 2 名、安全工程师 1 名，均须提供有效资质证明。',
    clause: '项目组织与人员',
    signals: ['项目经理', '网络工程师', '安全工程师', '技术负责人', '工程师'],
    strong: ['网络工程师 2 名', '安全工程师', '资质证书', '职称证书', '资格证书', '社保'],
    partial: ['工程师'],
    keywords: ['项目组', '人员配置', '项目团队', '资质', '证书', '岗位', '人员'],
    finding: '响应文件没有按招标要求逐项给出岗位人数与资质证明。',
    suggestion: '按岗位列出姓名、职称、证书编号和项目投入时间，缺岗时同步补充履历页。',
    impact: '人员配置属于资格审查项，缺岗可能在评审阶段直接失分。',
  },
  {
    id: 'RV-03',
    dimension: 'compliance',
    title: '投标保证金与资格证明材料未见响应',
    kind: '形式要件缺失',
    severity: '高风险',
    weight: 16,
    owner: '商务负责人',
    deadline: '递交前复核',
    requirement: '投标文件须附投标保证金凭证、营业执照副本及无重大违法记录声明。',
    clause: '资格与形式要求',
    signals: ['投标保证金', '保证金', '营业执照', '无重大违法记录', '法定代表人', '授权委托书', '资格审查表'],
    strong: ['投标保证金', '营业执照', '资格审查表', '授权委托书'],
    partial: ['保证金', '营业执照'],
    keywords: ['资格', '证明材料', '声明', '副本', '盖章', '签字', '密封', '正本'],
    finding: '未在响应文件中检出保证金凭证与资格证明材料的形式响应。',
    suggestion: '逐项核对资格证明清单，在正文目录中标明材料所在页码并完成签字盖章。',
    impact: '形式要件缺失可能导致废标，属于递交阶段的硬性风险。',
  },
  {
    id: 'RV-04',
    dimension: 'technical',
    title: '技术方案缺少可核查的实现路径',
    kind: '方案深度不足',
    severity: '中风险',
    weight: 14,
    owner: '技术方案负责人',
    deadline: '方案章节复核',
    requirement: '技术方案须说明总体架构、实施步骤、关键技术与异常处理机制。',
    clause: '技术方案',
    signals: ['总体架构', '系统架构', '技术架构', '实施步骤', '实施方案', '关键技术', '异常处理', '故障处理', '双活', '容灾', '冗余'],
    strong: ['总体架构', '实施步骤', '异常处理', '关键技术', '容灾', '冗余'],
    partial: ['架构', '实施方案'],
    keywords: ['技术方案', '架构', '设计', '部署', '网络', '设备', '平台', '系统'],
    finding: '技术章节偏重理念描述，缺少架构、实施步骤和异常处理的可核查内容。',
    suggestion: '补充总体架构图、分阶段实施步骤、关键技术与异常处理流程的对应章节。',
    impact: '方案缺少实现路径会影响技术评分深度，也难以支撑后续履约。',
  },
  {
    id: 'RV-05',
    dimension: 'delivery',
    title: '验收交付物目录缺少版本管理说明',
    kind: '交付边界模糊',
    severity: '中风险',
    weight: 13,
    owner: '交付文档负责人',
    deadline: '验收章节复核',
    requirement: '项目验收应提交配置清单、测试报告、运维手册和培训记录，所有交付物须标明版本号。',
    clause: '项目验收',
    signals: ['配置清单', '测试报告', '运维手册', '培训记录', '交付物', '版本号', '变更记录', '验收报告'],
    strong: ['配置清单', '测试报告', '运维手册', '版本号'],
    partial: ['交付物', '验收'],
    keywords: ['交付', '验收', '文档', '资料', '提交', '清单', '版本'],
    finding: '交付目录未覆盖全部交付物，也没有版本号与变更记录的要求。',
    suggestion: '按招标要求建立交付物清单，为每项补上版本号、提交时间、责任人和变更记录字段。',
    impact: '交付边界不清会在验收阶段产生争议，运维接手也缺少版本依据。',
  },
  {
    id: 'RV-06',
    dimension: 'service',
    title: '培训与安全留痕材料未形成闭环',
    kind: '证明材料不足',
    severity: '中风险',
    weight: 12,
    owner: '安全管理负责人',
    deadline: '交付方案复核',
    requirement: '中标方须在项目启动后 10 个工作日内完成全员数据安全培训并留存签到、考试及复训记录。',
    clause: '数据安全管理',
    signals: ['数据安全', '培训', '签到', '考试', '复训', '安全培训', '宣贯', '演练'],
    strong: ['签到记录', '考试记录', '复训', '安全培训', '培训计划'],
    partial: ['培训', '签到'],
    keywords: ['安全', '应急', '演练', '预案', '等级保护', '保密'],
    finding: '响应描述了培训动作，但未覆盖签到、考试、复训三项留痕要求。',
    suggestion: '增加培训计划、签到模板、考试合格线和复训触发条件，并明确归档责任人。',
    impact: '培训动作缺少可核验材料，验收时无法证明安全要求已经闭环。',
  },
  {
    id: 'RV-07',
    dimension: 'coverage',
    title: '服务范围与覆盖口径表述过宽',
    kind: '响应范围待确认',
    severity: '低风险',
    weight: 10,
    owner: '现场服务负责人',
    deadline: '服务范围复核',
    requirement: '服务范围覆盖郑州主城区 12 个营业网点，必要时支持省内临时调度。',
    clause: '服务范围',
    signals: ['营业网点', '12 个', '12个', '主城区', '覆盖', '网点清单', '临时调度', '省内'],
    strong: ['网点清单', '12 个营业网点', '12个营业网点', '临时调度'],
    partial: ['网点', '覆盖'],
    keywords: ['服务范围', '网点', '区域', '覆盖', '驻场'],
    finding: '响应方承诺了区域支持，但未列明网点覆盖范围和临时调度机制。',
    suggestion: '补充网点清单、驻场排班和临时调度联系人，把服务边界写到可执行程度。',
    impact: '服务范围表达过宽会在执行阶段产生范围争议。',
  },
  {
    id: 'RV-08',
    dimension: 'coverage',
    title: '报价构成与费用口径未完整响应',
    kind: '商务响应待确认',
    severity: '中风险',
    weight: 14,
    owner: '商务负责人',
    deadline: '商务章节复核',
    requirement: '投标报价须列明分项单价、税率、报价包含项及不包含项说明。',
    clause: '报价要求',
    signals: ['分项报价', '单价', '税率', '包含', '不含', '报价明细', '报价表', '总价', '元'],
    strong: ['分项报价', '报价明细', '税率', '不含项', '包含项'],
    partial: ['总价', '报价'],
    keywords: ['报价', '费用', '清单', '价格', '商务'],
    finding: '未检出完整的分项报价、税率与费用包含范围的说明。',
    suggestion: '补充分项报价表，写明税率、报价包含项和不含项，与评标办法口径保持一致。',
    impact: '报价口径不明可能导致废标，也容易在合同阶段产生费用争议。',
  },
  {
    id: 'RV-09',
    dimension: 'technical',
    title: '项目周期与里程碑缺少响应',
    kind: '进度计划缺失',
    severity: '中风险',
    weight: 12,
    owner: '项目交付负责人',
    deadline: '进度章节复核',
    requirement: '投标人须响应招标要求的服务周期，并给出各阶段里程碑与人员投入计划。',
    clause: '服务周期',
    signals: ['服务周期', '项目周期', '工期', '里程碑', '进度计划', '工作日', '个月', '阶段'],
    strong: ['里程碑', '进度计划', '服务周期'],
    partial: ['工期', '周期'],
    keywords: ['计划', '周期', '进度', '阶段', '工期'],
    finding: '响应文件没有给出完整的服务周期和各阶段里程碑安排。',
    suggestion: '列出总体服务周期、分阶段里程碑与关键节点的人员投入安排。',
    impact: '进度安排缺失会影响交付可行性判断。',
  },
  {
    id: 'RV-10',
    dimension: 'compliance',
    title: '文件签署与装订要求未确认',
    kind: '形式要件待确认',
    severity: '低风险',
    weight: 8,
    owner: '商务负责人',
    deadline: '装订前复核',
    requirement: '投标文件须逐页加盖公章或骑缝章，并在规定位置由法定代表人或授权代表签署。',
    clause: '文件签署',
    signals: ['法定代表人', '授权代表', '骑缝章', '盖章', '签字', '签署', '密封', '标注'],
    strong: ['骑缝章', '法定代表人', '授权代表'],
    partial: ['盖章', '签字', '签署'],
    keywords: ['装订', '密封', '份数', '副本', '正本', '签章'],
    finding: '响应文件中未见签署与装订方式的说明。',
    suggestion: '在编制说明中写明签章方式、密封方式和正副本份数，并在递交前逐页核对。',
    impact: '签署或装订不符合要求属于形式废标项。',
  },
]

function buildMatcher(signals) {
  const escaped = signals.map(value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  return new RegExp(escaped.join('|'), 'i')
}

function normalize(text) {
  return String(text).replace(/\s+/g, '')
}

function scoreRule(rule, tenderText, responseText) {
  const tender = normalize(tenderText)
  const response = normalize(responseText)
  const signalMatcher = buildMatcher(rule.signals)

  const tenderHit = signalMatcher.test(tender)
  const tenderKeywordHit = rule.keywords.some(value => tender.includes(normalize(value)))
  const responseHit = signalMatcher.test(response)
  const strongHits = rule.strong.filter(value => response.includes(normalize(value))).length
  const partialHits = rule.partial.filter(value => response.includes(normalize(value))).length
  const keywordHits = rule.keywords.filter(value => response.includes(normalize(value))).length
  const strongTenderHits = rule.strong.filter(value => tender.includes(normalize(value))).length

  if (!tenderHit && tenderKeywordHit === 0 && strongTenderHits === 0) {
    return { state: 'not-applicable', score: null }
  }

  let score = 0
  if (responseHit) score += 30
  score += Math.min(strongHits, 3) * 22
  score += Math.min(partialHits, 3) * 8
  score += Math.min(keywordHits, 4) * 4
  score = Math.min(100, score)

  let state = 'missing'
  if (strongHits >= 2 && score >= 70) state = 'covered'
  else if (score >= 45) state = 'partial'
  else if (score > 0) state = 'weak'

  const evidence = state === 'missing' ? null : findEvidence(responseText, rule)
  const matchedTerms = rule.strong.filter(value => response.includes(normalize(value)))
  const missingTerms = rule.strong.filter(value => !response.includes(normalize(value)))
  const tenderTerms = rule.strong.filter(value => tender.includes(normalize(value)))
  return { state, score, evidence, strongHits, partialHits, matchedTerms, missingTerms, tenderTerms }
}

function findEvidence(responseText, rule) {
  const lines = responseText.split('\n').map(line => line.trim()).filter(Boolean)
  const matcher = buildMatcher(rule.signals)
  for (const line of lines) {
    if (matcher.test(line) && line.length <= 400) return line
  }
  for (const line of lines) {
    if (line.length <= 400) return line
  }
  return null
}

function locatePage(pages, needle) {
  if (!needle) return null
  const target = normalize(needle).slice(0, 40)
  if (!target) return null
  for (const page of pages) {
    if (normalize(page.text).includes(target)) return page.index
  }
  return null
}

function severityFor(rule, state) {
  if (state === 'covered') return '通过'
  if (state === 'partial') {
    if (rule.severity === '高风险') return '中风险'
    return rule.severity
  }
  return rule.severity
}

function issueSeverity(rule, state) {
  return state === 'missing' ? rule.severity : severityFor(rule, state)
}

export function reviewDocuments({ tender, response }) {
  const tenderText = tender.pages.map(page => page.text).join('\n')
  const responseText = response.pages.map(page => page.text).join('\n')

  const evaluated = RULES.map(rule => ({ rule, result: scoreRule(rule, tenderText, responseText) }))
  const applicable = evaluated.filter(item => item.result.state !== 'not-applicable')

  const issues = applicable
    .filter(item => item.result.state !== 'covered')
    .sort((left, right) => {
      const leftSeverity = issueSeverity(left.rule, left.result.state)
      const rightSeverity = issueSeverity(right.rule, right.result.state)
      const delta = SEVERITY_RANK[leftSeverity] - SEVERITY_RANK[rightSeverity]
      if (delta !== 0) return delta
      return right.rule.weight - left.rule.weight
    })
    .map((item, index) => {
      const { rule, result } = item
      const severity = issueSeverity(rule, result.state)
      const tenderPage = locatePage(tender.pages, rule.requirement) ?? locatePage(tender.pages, rule.strong[0])
      const responsePage = locatePage(response.pages, result.evidence) ?? locatePage(response.pages, rule.strong[0])
      const confidence = result.state === 'missing'
        ? Math.min(96, 72 + Math.min(24, rule.strong.length * 6))
        : Math.min(99, 80 + Math.min(19, Math.round(result.score / 5)))
      return {
        id: rule.id,
        number: String(index + 1).padStart(2, '0'),
        title: rule.title,
        kind: rule.kind,
        severity,
        dimension: rule.dimension,
        dimensionLabel: DIMENSIONS.find(entry => entry.key === rule.dimension).label,
        tenderPage: tenderPage ? `p.${tenderPage}` : '未检出',
        responsePage: responsePage ? `p.${responsePage}` : '未检出',
        tenderQuote: pickQuote(tender.pages, rule.requirement) || rule.requirement,
        responseQuote: result.evidence || '响应文件中未检出与该条款对应的表述。',
        tenderTerms: result.tenderTerms,
        matchedTerms: result.matchedTerms,
        missingTerms: result.missingTerms,
        finding: rule.finding,
        suggestion: rule.suggestion,
        clause: rule.clause,
        confidence,
        action: rule.suggestion,
        owner: rule.owner,
        deadline: rule.deadline,
        impact: rule.impact,
        matchState: result.state,
      }
    })

  const dimensionResults = DIMENSIONS.map(dimension => {
    const rules = applicable.filter(item => item.rule.dimension === dimension.key)
    if (!rules.length) {
      return { ...dimension, score: null, covered: 0, total: 0, issues: 0, state: 'not-applicable' }
    }
    const totalScore = rules.reduce((sum, item) => sum + (item.result.score ?? 0), 0)
    const score = Math.round(totalScore / rules.length)
    const covered = rules.filter(item => item.result.state === 'covered').length
    const dimensionIssues = issues.filter(issue => issue.dimension === dimension.key)
    const state = score >= 75 ? 'good' : score >= 50 ? 'attention' : 'risk'
    return { ...dimension, score, covered, total: rules.length, issues: dimensionIssues.length, state }
  })

  const scored = dimensionResults.filter(dimension => dimension.score !== null)
  const weightTotal = scored.reduce((sum, dimension) => sum + dimension.weight, 0)
  const weightedBase = scored.reduce((sum, dimension) => sum + dimension.score * dimension.weight, 0)
  const overall = weightTotal ? Math.round(weightedBase / weightTotal) : 0

  const highRisk = issues.filter(issue => issue.severity === '高风险').length
  const mediumRisk = issues.filter(issue => issue.severity === '中风险').length
  const lowRisk = issues.filter(issue => issue.severity === '低风险').length
  const passed = applicable.filter(item => item.result.state === 'covered').length

  const recommendation = highRisk > 0 ? '风险拦截' : mediumRisk > 0 ? '需复核' : '可提交'

  return {
    overall,
    recommendation,
    dimensions: dimensionResults,
    issues,
    summary: {
      rules: applicable.length,
      passed,
      issues: issues.length,
      highRisk,
      mediumRisk,
      lowRisk,
      tenderPages: tender.pageCount,
      responsePages: response.pageCount,
      tenderChars: tender.charCount,
      responseChars: response.charCount,
    },
  }
}

function pickQuote(pages, needle) {
  if (!needle) return null
  const target = normalize(needle).slice(0, 40)
  if (!target) return null
  for (const page of pages) {
    for (const line of page.text.split('\n')) {
      const clean = line.trim()
      if (clean && normalize(clean).includes(target)) return clean.slice(0, 400)
    }
  }
  return null
}
