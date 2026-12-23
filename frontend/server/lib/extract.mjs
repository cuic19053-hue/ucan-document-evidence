import { Buffer } from 'node:buffer'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const run = promisify(execFile)

const MAX_CHARS = 500000
const MAX_PAGES = 400
const PAGE_BODY_CHARS = 2600

export const UPLOAD_KINDS = ['pdf', 'docx', 'doc', 'text']

export function classifyUpload(fileName = '', mimeType = '') {
  const name = String(fileName)
  const dot = name.lastIndexOf('.')
  const ext = dot === -1 ? '' : name.slice(dot).toLowerCase()
  if (ext === '.pdf' || mimeType === 'application/pdf') return 'pdf'
  if (ext === '.docx' || mimeType.includes('wordprocessingml')) return 'docx'
  if (ext === '.doc' || mimeType === 'application/msword') return 'doc'
  return 'text'
}

function normalizeText(raw) {
  return String(raw)
    .replace(/\r\n?/g, '\n')
    .replace(/[\u00a0\u3000]/g, ' ')
    .replace(/[ \t]+/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .replace(/(?<=[\u4e00-\u9fff]) (?=[\u4e00-\u9fff])/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function chunkPlainText(text) {
  const blocks = String(text).split(/\n{2,}/)
  const pages = []
  let buffer = ''
  for (const block of blocks) {
    const piece = block.trim()
    if (!piece) continue
    if (buffer && buffer.length + piece.length > PAGE_BODY_CHARS) {
      pages.push(buffer)
      buffer = piece
    } else {
      buffer = buffer ? `${buffer}\n${piece}` : piece
    }
  }
  if (buffer) pages.push(buffer)
  return pages
}

function toPages(sections) {
  const pages = []
  let index = 1
  for (const section of sections) {
    const text = normalizeText(section)
    if (!text) continue
    pages.push({ index, text })
    index += 1
    if (pages.length >= MAX_PAGES) break
  }
  return pages
}

async function extractPdf(buffer) {
  const pdfjs = await import('pdfjs-dist/legacy/build/pdf.mjs')
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
    useSystemFonts: false,
    verbosity: 0,
  })
  const document = await loadingTask.promise
  const sections = []
  try {
    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber)
      const content = await page.getTextContent()
      const text = content.items
        .map(item => (typeof item.str === 'string' ? item.str + (item.hasEOL ? '\n' : '') : ''))
        .join('')
      sections.push(text)
      page.cleanup()
    }
  } finally {
    await document.destroy()
  }
  return toPages(sections)
}

async function extractDocx(buffer) {
  const mammoth = (await import('mammoth')).default
  const result = await mammoth.extractRawText({ buffer })
  const sections = String(result.value || '').split('\f')
  return toPages(sections.length > 1 ? sections : chunkPlainText(result.value || ''))
}

async function extractLegacyDoc(buffer, fileName) {
  if (process.platform !== 'darwin') {
    const error = new Error('旧版 .doc 需要先另存为 .docx 后再上传')
    error.statusCode = 415
    throw error
  }
  const tempFile = `${process.env.TMPDIR || '/tmp'}/ucan-doc-${Date.now()}-${fileName.replace(/[^\w.-]/g, '_')}`
  const fs = await import('node:fs/promises')
  await fs.writeFile(tempFile, buffer)
  try {
    const { stdout } = await run('textutil', ['-convert', 'txt', '-stdout', tempFile], { maxBuffer: 32 * 1024 * 1024 })
    return toPages(chunkPlainText(stdout))
  } catch (error) {
    const failure = new Error('旧版 .doc 解析失败，请另存为 .docx 或 .pdf 后重试')
    failure.statusCode = 422
    throw failure
  } finally {
    await fs.rm(tempFile, { force: true }).catch(() => undefined)
  }
}

export async function extractDocument({ buffer, fileName = '', mimeType = '' }) {
  const kind = classifyUpload(fileName, mimeType)
  let pages
  if (kind === 'pdf') pages = await extractPdf(buffer)
  else if (kind === 'docx') pages = await extractDocx(buffer)
  else if (kind === 'doc') pages = await extractLegacyDoc(buffer, fileName)
  else pages = toPages(chunkPlainText(buffer.toString('utf8')))

  if (!pages.length) {
    const error = new Error('文件没有可读取的正文内容，请确认文件未加密且包含文本')
    error.statusCode = 422
    throw error
  }

  const text = pages.map(page => page.text).join('\n').slice(0, MAX_CHARS)
  return {
    kind,
    pageCount: pages.length,
    charCount: text.length,
    pages: pages.map(page => ({ index: page.index, text: page.text.slice(0, 40000) })),
  }
}
