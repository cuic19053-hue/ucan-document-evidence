import PDFDocument from 'pdfkit'
import { accessSync } from 'node:fs'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)

/*
 * Font strategy.
 *
 * Only one family is registered: a Unicode-capable sans face. A second
 * monospace family is registered for digits and Latin identifiers only, and
 * every string that may contain Chinese is forced onto the sans face. Mixing
 * faces mid-sentence would render CJK as missing glyph boxes.
 */
const SANS_CANDIDATES = [
  '/System/Library/Fonts/Supplemental/Arial Unicode.ttf',
  '/Library/Fonts/Arial Unicode.ttf',
  '/usr/share/fonts/truetype/noto/NotoSansCJK-Regular.ttc',
  '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc',
]

const MONO_CANDIDATES = [
  '/System/Library/Fonts/Supplemental/Courier New.ttf',
  '/Library/Fonts/Andale Mono.ttf',
  '/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf',
]

function firstExisting(paths) {
  for (const path of paths) {
    try {
      accessSync(path)
      return path
    } catch {
      // try the next candidate
    }
  }
  return null
}

const SANS_FONT = firstExisting(SANS_CANDIDATES)
const MONO_FONT = firstExisting(MONO_CANDIDATES)

const COLORS = {
  ink: '#1c2024',
  muted: '#60646c',
  faint: '#8b8d98',
  line: '#e0e1e6',
  rule: '#cdced6',
  red: '#dc3e42',
  amber: '#ab6400',
  jade: '#208368',
  blue: '#0d74ce',
}

const CJK_PATTERN = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/

function severityColor(severity) {
  if (severity === '高风险') return COLORS.red
  if (severity === '中风险') return COLORS.amber
  return COLORS.blue
}

/**
 * A monospace run is only safe when the string contains no CJK characters.
 * Callers pass the whole cell value, so the check happens here rather than
 * at every call site.
 */
function faceFor(value, preferMono) {
  if (preferMono && MONO_FONT && !CJK_PATTERN.test(value)) return 'mono'
  return 'sans'
}

function drawTableRow(doc, columns, options = {}) {
  const { fill, top = doc.y } = options
  const rowHeight = options.height ?? 22
  if (fill) {
    doc.save().rect(doc.page.margins.left, top, doc.page.width - doc.page.margins.left - doc.page.margins.right, rowHeight).fill(fill).restore()
  }
  let x = doc.page.margins.left
  for (const column of columns) {
    doc
      .font(faceFor(column.value, column.mono))
      .fontSize(column.size ?? 9)
      .fillColor(column.color ?? COLORS.ink)
      .text(column.value, x + (column.pad ?? 6), top + 6, {
        width: column.width - (column.pad ?? 6) * 2,
        lineBreak: false,
        ellipsis: true,
      })
    x += column.width
  }
  doc.y = top + rowHeight
  // Drawing a row leaves the text cursor at the right margin. Reset it so the
  // next heading starts from the left edge instead of inheriting that offset.
  doc.x = doc.page.margins.left
}

/**
 * Adds a page when the next block would not fit, so a table never straddles
 * a page break in the middle of a row.
 */
function ensureSpace(doc, needed, draw) {
  const bottom = doc.page.height - doc.page.margins.bottom
  if (doc.y + needed > bottom) {
    doc.addPage()
  }
  draw()
  return doc.y
}

export function buildReportPdf(report) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: 'A4',
      margin: 46,
      bufferPages: true,
      info: {
        Title: '投标文件质检报告',
        Author: '一站式多维 AI 标书评审工作台',
        Subject: 'UCAN 赛题 29 投标文件 AI 全量质检',
      },
    })
    const chunks = []
    doc.on('data', chunk => chunks.push(chunk))
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)

    if (SANS_FONT) doc.registerFont('sans', SANS_FONT)
    else doc.registerFont('sans', 'Helvetica')
    if (MONO_FONT) doc.registerFont('mono', MONO_FONT)

    const left = doc.page.margins.left
    const contentWidth = doc.page.width - left - doc.page.margins.right

    doc.font('sans').fontSize(8).fillColor(COLORS.faint)
    doc.text('UNICOM AI HACKATHON / DOCUMENT QA REPORT', left, 46, { characterSpacing: 0.8 })
    doc.moveDown(0.4)
    doc.fontSize(20).fillColor(COLORS.ink).text('投标文件质检报告', { width: contentWidth })
    doc.moveDown(0.3)
    doc.fontSize(9).fillColor(COLORS.muted)
      .text(`运行编号 DOC-QA-04    生成时间 ${new Date(report.generatedAt).toLocaleString('zh-CN')}`)
    doc.moveDown(0.8)

    doc.moveTo(left, doc.y).lineTo(left + contentWidth, doc.y).lineWidth(0.5).strokeColor(COLORS.rule).stroke()
    doc.moveDown(0.9)

    const summary = report.summary || {}
    const cards = [
      { label: '综合评分', value: String(report.overall ?? 0), unit: '/ 100', color: report.recommendation === '可提交' ? COLORS.jade : report.recommendation === '需复核' ? COLORS.amber : COLORS.red },
      { label: '提交建议', value: report.recommendation || '待审核', unit: '', color: COLORS.ink },
      { label: '待闭环风险', value: String(summary.open ?? 0), unit: '条', color: (summary.open ?? 0) > 0 ? COLORS.amber : COLORS.jade },
      { label: '核验条款', value: String(summary.rules ?? 0), unit: '条', color: COLORS.ink },
    ]

    const cardWidth = (contentWidth - 12) / 4
    const cardTop = doc.y
    cards.forEach((card, index) => {
      const x = left + index * (cardWidth + 4)
      doc.save().rect(x, cardTop, cardWidth, 60).fillColor('#f9f9fb').fill().restore()
      doc.save().rect(x, cardTop, cardWidth, 60).lineWidth(0.5).strokeColor(COLORS.line).stroke().restore()
      doc.font('sans').fontSize(8).fillColor(COLORS.faint).text(card.label, x + 12, cardTop + 11)
      doc.font(faceFor(card.value, true)).fontSize(18).fillColor(card.color)
        .text(card.value, x + 12, cardTop + 25, { lineBreak: false, width: cardWidth - 24 })
      if (card.unit) {
        const width = doc.widthOfString(card.value)
        doc.font('sans').fontSize(9).fillColor(COLORS.faint).text(card.unit, x + 12 + width + 6, cardTop + 33, { lineBreak: false })
      }
    })
    doc.y = cardTop + 60
    doc.x = left
    doc.moveDown(1.1)

    doc.font('sans').fontSize(11).fillColor(COLORS.ink).text('维度评分', left, doc.y, { width: contentWidth })
    doc.moveDown(0.45)

    const dimensionColumns = [
      { value: '评分维度', width: contentWidth * 0.34, size: 9 },
      { value: '权重', width: contentWidth * 0.13, size: 9, mono: true },
      { value: '得分', width: contentWidth * 0.13, size: 9, mono: true },
      { value: '通过', width: contentWidth * 0.17, size: 9, mono: true },
      { value: '待处理', width: contentWidth * 0.23, size: 9, mono: true },
    ]
    drawTableRow(doc, dimensionColumns.map(column => ({ ...column, color: COLORS.faint })), { fill: '#f9f9fb', height: 20 })
    for (const dimension of report.dimensions || []) {
      const tone = dimension.state === 'good' ? COLORS.jade : dimension.state === 'attention' ? COLORS.amber : dimension.state === 'risk' ? COLORS.red : COLORS.muted
      drawTableRow(doc, [
        { value: dimension.label, width: contentWidth * 0.34, size: 9 },
        { value: `${dimension.weight}%`, width: contentWidth * 0.13, size: 9, mono: true, color: COLORS.muted },
        { value: dimension.score === null ? '未适用' : String(dimension.score), width: contentWidth * 0.13, size: 9, mono: true, color: tone },
        { value: `${dimension.covered}/${dimension.total}`, width: contentWidth * 0.17, size: 9, mono: true, color: COLORS.muted },
        { value: dimension.issues ? `${dimension.issues} 项` : '通过', width: contentWidth * 0.23, size: 9, mono: true, color: dimension.issues ? COLORS.amber : COLORS.jade },
      ], { height: 22 })
    }
    doc.moveDown(1.1)

    doc.font('sans').fontSize(11).fillColor(COLORS.ink).text('风险清单', left, doc.y, { width: contentWidth })
    doc.moveDown(0.45)

    const issueColumns = [
      { value: '编号', width: contentWidth * 0.09, size: 8.5, mono: true },
      { value: '风险项', width: contentWidth * 0.34, size: 8.5 },
      { value: '等级', width: contentWidth * 0.11, size: 8.5 },
      { value: '招标', width: contentWidth * 0.11, size: 8.5, mono: true },
      { value: '响应', width: contentWidth * 0.11, size: 8.5, mono: true },
      { value: '状态', width: contentWidth * 0.24, size: 8.5 },
    ]
    drawTableRow(doc, issueColumns.map(column => ({ ...column, color: COLORS.faint })), { fill: '#f9f9fb', height: 20 })

    for (const issue of report.issues || []) {
      ensureSpace(doc, 22, () => {
        drawTableRow(doc, [
          { value: issue.id, width: contentWidth * 0.09, size: 8.5, mono: true, color: COLORS.muted },
          { value: issue.title, width: contentWidth * 0.34, size: 8.5 },
          { value: issue.severity, width: contentWidth * 0.11, size: 8.5, color: severityColor(issue.severity) },
          { value: issue.tenderPage, width: contentWidth * 0.11, size: 8.5, mono: true, color: COLORS.muted },
          { value: issue.responsePage, width: contentWidth * 0.11, size: 8.5, mono: true, color: COLORS.muted },
          { value: issue.handled ? '已闭环' : '待处理', width: contentWidth * 0.24, size: 8.5, color: issue.handled ? COLORS.jade : COLORS.amber },
        ], { height: 22 })
      })
    }
    doc.moveDown(1.1)

    const detailIssues = (report.issues || []).filter(issue => issue.handled || issue.severity === '高风险')
    if (detailIssues.length) {
      ensureSpace(doc, 40, () => {
        doc.font('sans').fontSize(11).fillColor(COLORS.ink).text('重点条款核验', left, doc.y, { width: contentWidth })
        doc.moveDown(0.45)
      })

      for (const issue of detailIssues) {
        ensureSpace(doc, 56, () => {
          const rowTop = doc.y
          doc.font(faceFor(issue.id, true)).fontSize(8.5).fillColor(COLORS.muted)
            .text(issue.id, left, rowTop, { width: 34, lineBreak: false })
          doc.font('sans').fontSize(9).fillColor(COLORS.ink)
            .text(issue.title, left + 40, rowTop, { width: contentWidth - 40 })
          doc.y = rowTop + 15

          const matched = issue.matchedTerms || []
          const missing = issue.missingTerms || []
          if (matched.length || missing.length) {
            doc.font('sans').fontSize(8.5).fillColor(COLORS.faint)
              .text('关键表述', left + 40, doc.y, { width: 60, lineBreak: false })
            let x = left + 104
            const chipTop = doc.y - 2
            for (const term of matched) {
              const width = doc.font('sans').fontSize(8.5).widthOfString(term) + 10
              if (x + width > left + contentWidth) { x = left + 104; doc.y = chipTop + 14 }
              doc.save().roundedRect(x, chipTop, width, 12, 2).fillColor('#e6f7ed').fill().restore()
              doc.font('sans').fontSize(8.5).fillColor(COLORS.jade).text(term, x + 5, chipTop + 2, { lineBreak: false })
              x += width + 5
            }
            for (const term of missing) {
              const width = doc.font('sans').fontSize(8.5).widthOfString(term) + 10
              if (x + width > left + contentWidth) { x = left + 104; doc.y = chipTop + 14 }
              doc.save().roundedRect(x, chipTop, width, 12, 2).fillColor('#fff7f7').fill().restore()
              doc.font('sans').fontSize(8.5).fillColor(COLORS.red).text(term, x + 5, chipTop + 2, { lineBreak: false })
              x += width + 5
            }
            doc.y = chipTop + 16
          }
          doc.moveDown(0.5)
        })
      }
      doc.moveDown(0.6)
    }

    const logEntries = Object.entries(report.resolutionLog || {})
    if (logEntries.length) {
      ensureSpace(doc, 40, () => {
        doc.font('sans').fontSize(11).fillColor(COLORS.ink).text('处理记录', left, doc.y, { width: contentWidth })
        doc.moveDown(0.45)
      })

      for (const [id, note] of logEntries) {
        ensureSpace(doc, 26, () => {
          const rowTop = doc.y
          doc.font(faceFor(id, true)).fontSize(8.5).fillColor(COLORS.faint).text(id, left, rowTop, { width: 36, lineBreak: false })
          doc.font('sans').fontSize(9).fillColor(COLORS.ink)
            .text(note, left + 42, rowTop, { width: contentWidth - 42 })
          doc.y = rowTop + 16
          doc.moveDown(0.35)
        })
      }
      doc.moveDown(0.4)
    }

    doc.font('sans').fontSize(8.5).fillColor(COLORS.faint)
    doc.text('评分由规则匹配上传文件正文得出，结论需人工复核确认。最终判断由项目负责人保留。', left, doc.y + 8, { width: contentWidth, align: 'left' })

    const range = doc.bufferedPageRange()
    for (let index = 0; index < range.count; index += 1) {
      doc.switchToPage(range.start + index)
      // The footer sits inside the bottom margin. Without this the text
      // overflows the margin and PDFKit appends a blank page for each footer.
      doc.page.margins.bottom = 0
      doc.font('sans').fontSize(8).fillColor(COLORS.faint)
        .text(`第 ${index + 1} / ${range.count} 页`, left, doc.page.height - 40, {
          width: contentWidth,
          align: 'center',
          lineBreak: false,
        })
      doc.page.margins.bottom = 46
    }

    doc.end()
  })
}
