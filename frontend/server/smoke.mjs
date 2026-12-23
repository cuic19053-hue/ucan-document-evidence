import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const port = Number(process.env.SMOKE_PORT || 4187)
const baseUrl = `http://127.0.0.1:${port}`
const tempDir = await mkdtemp(join(tmpdir(), 'unicom-hackathon-runtime-'))
const stateFile = join(tempDir, 'runtime-state.json')
let child = spawn(process.execPath, ['server/index.mjs'], {
  cwd: new URL('..', import.meta.url),
  env: { ...process.env, PORT: String(port), RUNTIME_STATE_FILE: stateFile },
  stdio: ['ignore', 'pipe', 'pipe'],
})

const failures = []
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms))

async function request(path, options) {
  const response = await fetch(`${baseUrl}${path}`, { headers: { 'Content-Type': 'application/json' }, ...options })
  const payload = await response.json()
  if (!response.ok) throw new Error(`${path} returned ${response.status}: ${JSON.stringify(payload)}`)
  return payload.data
}

async function waitForHealth() {
  for (let attempt = 0; attempt < 30; attempt += 1) {
    try {
      const health = await request('/api/health')
      if (health.status === 'READY') return health
    } catch {
      await sleep(100)
    }
  }
  throw new Error('API did not become ready')
}

async function stopChild() {
  if (!child || child.exitCode !== null) return
  child.kill('SIGTERM')
  await new Promise(resolve => child.once('exit', resolve))
}

function startChild() {
  child = spawn(process.execPath, ['server/index.mjs'], {
    cwd: new URL('..', import.meta.url),
    env: { ...process.env, PORT: String(port), RUNTIME_STATE_FILE: stateFile },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
}

async function check(name, operation) {
  try {
    await operation()
    console.log(`✓ ${name}`)
  } catch (error) {
    failures.push(`${name}: ${error.message}`)
    console.error(`✗ ${name} — ${error.message}`)
  }
}

try {
  const health = await waitForHealth()
  await check('health reports all four modules', () => {
    if (health.modules.length !== 4 || health.persistence !== 'local-json') throw new Error('module or persistence metadata mismatch')
  })

  await check('work-order query returns local queue', async () => {
    const result = await request('/api/work-orders?risk=critical')
    if (result.items.length !== 2) throw new Error(`expected 2 critical orders, got ${result.items.length}`)
  })

  await check('training agent creates and advances a session', async () => {
    const scenario = await request('/api/training/scenarios/sc-01')
    const session = await request('/api/training/sessions', { method: 'POST', body: JSON.stringify({ scenarioId: scenario.id }) })
    const advanced = await request(`/api/training/sessions/${session.id}/replies`, { method: 'POST', body: JSON.stringify({ replyIndex: 0 }) })
    if (advanced.session.turn !== 1 || advanced.session.history.length !== 1) throw new Error('training turn did not advance')
    const freeSession = await request('/api/training/sessions', { method: 'POST', body: JSON.stringify({ scenarioId: scenario.id }) })
    const freeResponse = await request(`/api/training/sessions/${freeSession.id}/replies`, { method: 'POST', body: JSON.stringify({ reply: '我先了解一下家里晚上有几台设备同时使用' }) })
    if (freeResponse.session.scores[0] <= 62 || !freeResponse.feedback.includes('真实使用场景')) throw new Error('free-text Agent evaluation did not use business evidence')
  })

  await check('SLA supervision completes with audit trail', async () => {
    const orderId = 'KDW-260121-018'
    await request(`/api/work-orders/${orderId}/supervisions`, { method: 'POST', body: JSON.stringify({ channel: 'team' }) })
    const closed = await request(`/api/work-orders/${orderId}/close`, { method: 'POST' })
    if (closed.supervision.status !== 'completed' || closed.audit.length < 2) throw new Error('supervision audit trail incomplete')
  })

  await check('document review scores the bundled sample', async () => {
    const run = await request('/api/document-qa/runs/run-04')
    if (!run.issues.length) throw new Error('sample documents produced no findings')
    if (run.dimensions.length !== 6) throw new Error(`expected 6 scoring dimensions, got ${run.dimensions.length}`)
    if (run.summary.rules !== 10) throw new Error(`expected 10 evaluated clauses, got ${run.summary.rules}`)
    if (run.summary.passed + run.summary.issues !== run.summary.rules) throw new Error('passed and open findings do not add up to the clause count')
    if (run.overall < 0 || run.overall > 100) throw new Error('overall score is out of range')
    const issue = run.issues[0]
    if (!issue.id || !issue.tenderQuote || !issue.finding || !issue.owner) throw new Error('finding is missing a field the workbench depends on')
    if (!Array.isArray(issue.missingTerms)) throw new Error('finding does not expose term verification results')
  })

  await check('document review writes a resolution', async () => {
    const before = await request('/api/document-qa/runs/run-04')
    const target = before.issues.find(item => !item.handled)
    if (!target) throw new Error('no open finding available for the resolution check')
    await request(`/api/document-qa/issues/${target.id}/resolution`, { method: 'POST', body: JSON.stringify({ note: 'smoke test resolution' }) })
    const rescanned = await request('/api/document-qa/runs/run-04/scan', { method: 'POST' })
    const rescannedIssue = rescanned.issues.find(item => item.id === target.id)
    if (!rescannedIssue?.handled || rescannedIssue.resolution !== 'smoke test resolution') throw new Error('full scan lost the handled state')
    const run = await request('/api/document-qa/runs/run-04')
    const issue = run.issues.find(item => item.id === target.id)
    if (!issue?.handled || issue.resolution !== 'smoke test resolution') throw new Error('document resolution was not persisted in runtime state')
    const reopened = await request(`/api/document-qa/issues/${target.id}/status`, { method: 'POST', body: JSON.stringify({ handled: false }) })
    const openBefore = before.issues.filter(item => !item.handled).length
    if (reopened.issue.handled || reopened.openCount !== openBefore) throw new Error('document status toggle was not persisted')
  })

  await check('uploaded documents are parsed and rescored', async () => {
    const tender = Buffer.from('招标文件正文\n\n项目组至少配置项目经理 1 名、网络工程师 2 名、安全工程师 1 名，均须提供有效资质证明。\n故障报修后 30 分钟内响应，4 小时内完成远程初判，重大故障 24 小时内恢复服务。\n投标保证金、营业执照副本须随投标文件一并提交。', 'utf8').toString('base64')
    const response = Buffer.from('投标响应文件正文\n\n我方提供 7×24 小时技术支持服务，及时响应客户故障报修需求。\n项目团队由项目经理 1 名、网络工程师 1 名及现场支持人员 2 名组成。', 'utf8').toString('base64')
    const uploaded = await request('/api/document-qa/runs/run-04/upload', {
      method: 'POST',
      body: JSON.stringify({ kind: 'tender', fileName: 'smoke-tender.txt', mimeType: 'text/plain', content: tender }),
    })
    if (uploaded.files.tender?.fileName !== 'smoke-tender.txt') throw new Error('uploaded file metadata was not recorded')
    if (!uploaded.files.tender.pageCount) throw new Error('uploaded file produced no pages')
    const withResponse = await request('/api/document-qa/runs/run-04/upload', {
      method: 'POST',
      body: JSON.stringify({ kind: 'response', fileName: 'smoke-response.txt', mimeType: 'text/plain', content: response }),
    })
    if (!withResponse.issues.length) throw new Error('uploaded documents produced no findings')
    if (withResponse.summary.tenderChars <= 0 || withResponse.summary.responseChars <= 0) throw new Error('uploaded text was not extracted')
    const reset = await request('/api/document-qa/runs/run-04/reset', { method: 'POST' })
    if (!reset.files.sample) throw new Error('reset did not restore the bundled sample')
  })

  await check('document report renders a valid PDF', async () => {
    const report = await request('/api/document-qa/runs/run-04/report', { method: 'POST' })
    if (report.status !== 'ready' || !report.fileName) throw new Error('document report summary is inconsistent')
    if (report.summary.rules !== 10) throw new Error('report does not carry the clause count')
    if (report.issues.length !== report.summary.rules - report.summary.passed) throw new Error('report finding count does not match the summary')
    const pdfResponse = await fetch(`${baseUrl}${report.downloadUrl}`)
    const pdfBytes = Buffer.from(await pdfResponse.arrayBuffer())
    if (!pdfResponse.ok || !pdfResponse.headers.get('content-type')?.includes('application/pdf')) throw new Error('report download did not return a PDF')
    if (!pdfBytes.subarray(0, 5).toString().startsWith('%PDF-')) throw new Error('generated report is not a PDF')
    if (!pdfBytes.toString('binary').includes('%%EOF')) throw new Error('generated report is truncated')
    if (!pdfBytes.toString('binary').includes('ArialUnicodeMS')) throw new Error('report is missing a CJK capable font')
  })

  await check('care-duty resource and confirmation are recorded', async () => {
    await request('/api/wellbeing/signals/signal-021/actions', { method: 'POST', body: JSON.stringify({ type: 'resource', resource: '工作节奏调整建议' }) })
    const firstConfirmation = await request('/api/wellbeing/signals/signal-021/actions', { method: 'POST', body: JSON.stringify({ type: 'confirm' }) })
    const duplicateConfirmation = await request('/api/wellbeing/signals/signal-021/actions', { method: 'POST', body: JSON.stringify({ type: 'confirm' }) })
    if (!duplicateConfirmation.idempotent || duplicateConfirmation.audit.length !== firstConfirmation.audit.length) throw new Error('duplicate care-duty confirmation was not idempotent')
    const signals = await request('/api/wellbeing/signals?groupId=delivery-east')
    const signal = signals.find(item => item.id === 'signal-021')
    if (!signal?.handled || !signal.resourceTouched.includes('工作节奏调整建议')) throw new Error('care-duty action was not recorded')
    const trends = await request('/api/wellbeing/trends?groupId=delivery-east')
    const audit = await request('/api/wellbeing/audit')
    if (trends.rhythm[6] !== 42 || audit.length < 1) throw new Error('care-duty trend or audit data was not returned')
  })

  await check('runtime state survives an API restart', async () => {
    await stopChild()
    startChild()
    const restartedHealth = await waitForHealth()
    if (restartedHealth.status !== 'READY') throw new Error('runtime did not restart cleanly')
    const order = await request('/api/work-orders/KDW-260121-018')
    if (order.supervision?.status !== 'completed' || order.audit.length < 2) throw new Error('SLA supervision was not restored after restart')
    const documentRun = await request('/api/document-qa/runs/run-04')
    if (!documentRun.issues.length) throw new Error('document findings were not restored after restart')
    if (documentRun.issues.some(item => item.handled)) throw new Error('document toggle state was not restored after restart')
    const signals = await request('/api/wellbeing/signals?groupId=delivery-east')
    if (!signals.find(item => item.id === 'signal-021')?.handled) throw new Error('care-duty audit state was not restored after restart')
  })
} finally {
  await stopChild()
  await rm(tempDir, { recursive: true, force: true })
}

if (failures.length) {
  console.error(`\n${failures.length} smoke check(s) failed`)
  process.exitCode = 1
} else {
  console.log('\nAll runtime smoke checks passed')
}
