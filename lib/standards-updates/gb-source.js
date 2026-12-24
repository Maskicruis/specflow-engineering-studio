/**
 * Official national-standard announcement sources (read-only GET).
 *
 * Two complementary public sources are read:
 *   - SAMR / 国家标准化管理委员会 national-standard announcements
 *     (GB / GB/T / GB/Z, non-engineering-construction);
 *   - MOHURD / 住房城乡建设部 engineering-construction national-standard
 *     announcements (GB 50xxx / GB/T 50xxx).
 *
 * The page fetches are bounded by one caller-provided deadline.  Announcement
 * detail pages are cached by announcement id in a small local JSON cache, so a
 * later daily refresh only has to fetch newly published announcements.
 */

import fs from 'node:fs/promises'
import path from 'node:path'

import { getDshHome } from './specflow.js'
import { extractStandardCodes } from './standard-code.js'

export const GB_COVERAGE_FROM = '2024-11-01'
export const GB_REQUEST_TIMEOUT_MS = 8000
export const GB_SNAPSHOT_DEADLINE_MS = 26000
export const SAMR_CONCURRENCY = 4
export const MOHURD_CONCURRENCY = 2

const CACHE_SCHEMA_VERSION = 2
const SAMR_ORIGIN = 'https://std.sacinfo.org.cn'
const SAMR_LIST_URL = `${SAMR_ORIGIN}/gnoc/queryList`
const SAMR_DETAIL_URL = `${SAMR_ORIGIN}/gnoc/queryInfo`
const MOHURD_ORIGIN = 'https://www.mohurd.gov.cn'
const MOHURD_LIST_API = `${MOHURD_ORIGIN}/api-gateway/jpaas-publish-server/front/page/build/unit`
const MOHURD_PAGE = `${MOHURD_ORIGIN}/gongkai/fdzdgknr/bzgg/index.html`

const WEB_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 DSH-standard-updates',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.6',
}

// Mirrors lib/source.js disciplineOf; kept local to avoid a module cycle.
const ELECTRICAL = /(电气|电气设备|电力|变电|配电|输电|电缆|导线|架空|防雷|接地|继电保护|自动化|通信|监控|并网|接入|逆变|电池|照明|机组|电机|风机|组件|逆变器|汇集|升压|无功|电压|短路|绝缘|储能系统|储能电站|充电|电能质量|一次调频|故障穿越|设备安装|集电线路|电化学)/
const CIVIL = /(土建|建筑|结构|基础|桩|地基|岩土|地质|勘察|勘测|混凝土|钢结构|防腐|抗震|荷载|塔架|塔筒|支架|施工|安装|防火|消防|暖通|给排水|总图|道路|场地|基坑|边坡|水土保持|生态|沙戈荒|石漠化|工期|定额|水库|闸门|启闭机|隧洞|坝|厂房|库盆|库址|矿坑|开关站|出线场|概算|投资|费用|经济|档案|归档)/

const SAMR_ENERGY_TITLE = /(光伏|太阳能|光热|风电|风能|风力发电|储能|蓄能|抽水蓄能|新能源|可再生能源|地热|干热岩|海洋能|潮汐能|波浪能|潮流能|氢能|制氢|加氢站|加氢机|加氢设施|加氢设备|燃料电池|生物质|清洁能源|充电站|充电桩|充电设施|电动汽车充电|换电站|电池更换站)/
const MOHURD_ENERGY_TITLE = /(新能源|光伏|太阳能|光热|风电|风能|风力发电|储能|蓄能|抽水蓄能|地热|海洋能|氢能|可再生能源|生物质|能源|电力|发电|电网|输变电|变配电|供电|充电(?:站|桩|设施)|电动汽车|电池更换站|换电站|kV|千伏|核能|核电|水电|节能)/

function localDay(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return ''
  return new Date(ms + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

function localDisciplineOf(title) {
  const result = []
  if (ELECTRICAL.test(title)) result.push('electrical')
  if (CIVIL.test(title)) result.push('civil')
  if (result.length === 0) result.push('general')
  return result
}

function decodeEntities(value) {
  return String(value ?? '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
}

function textFromHtml(html) {
  return decodeEntities(
    String(html ?? '')
      .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
      .replace(/<br\s*\/?>/gi, ' ')
      .replace(/<[^>]*>/g, ' '),
  )
    .replace(/[ \t\f\v\u00a0]+/g, ' ')
    .replace(/\s*\n\s*/g, ' ')
    .trim()
}

/** Convert YYYY-MM-DD / YYYY年M月D日 to epoch ms at 00:00 China Standard Time. */
export function dayMs(value) {
  const m = /(\d{4})\s*[-年.]\s*(\d{1,2})\s*[-月.]\s*(\d{1,2})/.exec(String(value ?? ''))
  if (!m) return null
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) - 8 * 60 * 60 * 1000
  return Number.isFinite(ms) ? ms : null
}

function dayString(value) {
  const ms = dayMs(value)
  return ms ? localDay(ms) : ''
}

function sameDayOrBefore(value, bound) {
  const day = dayString(value)
  return !!day && day <= bound
}

/** Standard display form, e.g. GB/T51048-2025 -> GB/T 51048-2025. */
export function displayGbCode(value) {
  const raw = textFromHtml(value).replace(/\s+/g, ' ').trim()
  const codes = extractStandardCodes(raw)
  return codes[0] || raw
}

function normalizedReplaceText(value) {
  const raw = textFromHtml(value).replace(/\s+/g, ' ').trim()
  if (!raw || /^(无|无替代|无替代标准?|\/|—+|-+|0|null|undefined)$/i.test(raw)) return ''
  const codes = extractStandardCodes(raw)
  return codes.length ? codes.join('、') : raw
}

function snippetError(error) {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return String(error)
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function fetchText(url, context, options = {}) {
  const { deadlineAt, requestTimeoutMs = GB_REQUEST_TIMEOUT_MS, signal, headers } = context
  const retries = Number.isInteger(options.retries) ? options.retries : 1
  let lastError = null
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (Date.now() >= deadlineAt) throw new Error('国标公告源总时限已到')
    const remaining = deadlineAt - Date.now()
    const timeoutMs = Math.max(50, Math.min(requestTimeoutMs, remaining))
    const timeoutSignal = AbortSignal.timeout(timeoutMs)
    const combined = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: { ...WEB_HEADERS, ...(headers || {}) },
        signal: combined,
      })
      if (!response.ok) throw new Error(`HTTP ${response.status}`)
      return await response.text()
    } catch (error) {
      lastError = error
      if (attempt < retries && Date.now() + 150 < deadlineAt && !signal?.aborted) await sleep(150)
    }
  }
  throw lastError || new Error('国标公告请求失败')
}

async function mapLimit(items, limit, worker) {
  let next = 0
  const runners = Array.from({ length: Math.min(Math.max(1, limit), items.length) }, async () => {
    while (next < items.length) {
      const index = next
      next += 1
      await worker(items[index], index)
    }
  })
  await Promise.all(runners)
}

/** Build the documented MOHURD JSON API URL for one page. */
export function buildMohurdListUrl(page, pageSize = 20) {
  const url = new URL(MOHURD_LIST_API)
  const params = {
    parseType: 'bulidstatic',
    webId: '86ca573ec4df405db627fdc2493677f3',
    tplSetId: 'fc259c381af3496d85e61997ea7771cb',
    pageType: 'column',
    tagId: '栏目-list',
    editType: 'null',
    pageId: 'Y53uSscFTKvrbHxaF9Cvp',
  }
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value)
  url.searchParams.set('paramJson', JSON.stringify({ pageNo: page, pageSize, search: '' }))
  return url.href
}

/** Parse the list JSON produced by MOHURD's list API. */
export function parseMohurdListHtml(html) {
  const source = String(html ?? '')
  const items = []
  const liPattern = /<li[^>]*class=["'][^"']*date[^"']*["'][^>]*>([\s\S]*?)<\/li>/gi
  let match
  while ((match = liPattern.exec(source)) !== null) {
    const block = match[1]
    const anchor = /<a\b[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/i.exec(block)
    if (!anchor) continue
    const href = decodeEntities(anchor[1])
    const titleAttr = /\btitle=["']([^"']*)["']/i.exec(anchor[0])
    const title = textFromHtml(titleAttr ? titleAttr[1] : anchor[2]).replace(/\s+/g, ' ').trim()
    const dateMatch = /<span[^>]*class=["'][^"']*date-info[^"']*["'][^>]*>([\s\S]*?)<\/span>/i.exec(block)
    const date = dateMatch ? textFromHtml(dateMatch[1]).trim() : ''
    if (href && title && date) items.push({ href, title, date })
  }
  const countMatch = /<[^>]*\bcount=["'](\d+)["'][^>]*>/i.exec(source)
  return { items, count: countMatch ? Number(countMatch[1]) : null }
}

/** Return the visible name from a SAMR name cell without the duplicated link text. */
function samrNameFromCell(cell) {
  const anchors = []
  for (const m of String(cell ?? '').matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)) {
    const value = textFromHtml(m[1])
    if (value && !anchors.includes(value)) anchors.push(value)
  }
  return anchors[0] || textFromHtml(cell)
}

/**
 * Parse the `#gblist` table of one SAMR announcement detail page.
 * Returns all data rows before any new-energy filtering, so the parser can be
 * tested and the caller can apply its title filter.
 *
 * @param {string} html
 * @param {{ content?: string, noticeDate?: string }} [notice]
 */
export function parseSamrDetailHtml(html, notice = {}) {
  const source = String(html ?? '')
  const noticeText = `${notice.content || ''} ${notice.content2 || ''}`
  if (/外文版|英文版|标准样品|国家标准样品/.test(noticeText)) {
    return { tableFound: false, skippedReason: 'foreign-or-sample', headers: [], rows: [] }
  }
  const anchor = source.search(/id\s*=\s*["']gblist["']/i)
  if (anchor < 0) return { tableFound: false, skippedReason: 'no-table', headers: [], rows: [] }
  const tableStart = source.indexOf('<table', anchor)
  if (tableStart < 0) return { tableFound: false, skippedReason: 'no-table', headers: [], rows: [] }
  const tableEnd = source.indexOf('</table>', tableStart)
  if (tableEnd < 0) return { tableFound: false, skippedReason: 'no-table', headers: [], rows: [] }
  const table = source.slice(tableStart, tableEnd + 8)

  const thead = /<thead[^>]*>([\s\S]*?)<\/thead>/i.exec(table)
  const headerHtml = thead ? thead[1] : (/<tr\b[^>]*>[\s\S]*?<\/tr>/i.exec(table)?.[0] || '')
  const headers = [...headerHtml.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/gi)]
    .map(m => textFromHtml(m[1]).replace(/\s+/g, ''))
  if (headers.length === 0) return { tableFound: true, skippedReason: 'unrecognized-header', headers, rows: [] }
  if (headers.some(h => h.includes('语种') || h.includes('外文'))) {
    return { tableFound: true, skippedReason: 'foreign', headers, rows: [] }
  }

  const serialIdx = headers.findIndex(h => h.includes('序号'))
  const codeIdx = headers.findIndex(h => !h.includes('序号') && (h.includes('标准编号') || h.includes('标准号') || h.includes('文件编号')))
  const titleIdx = headers.findIndex(h => h.includes('名称') && !h.includes('外文'))
  const replaceIdx = headers.findIndex(h => h.includes('代替'))
  const effectiveIdx = headers.findIndex(h => h.includes('实施日期'))
  const issueIdx = headers.findIndex(h => h.includes('发布日期'))
  if (codeIdx < 0 || titleIdx < 0) return { tableFound: true, skippedReason: 'unrecognized-header', headers, rows: [] }

  let body = table
  const tbody = /<tbody[^>]*>([\s\S]*?)<\/tbody>/i.exec(table)
  if (tbody) body = tbody[1]
  else if (thead) body = table.slice(thead.index + thead[0].length)

  const rows = []
  for (const rowMatch of body.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...rowMatch[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map(m => m[1])
    if (cells.length <= Math.max(codeIdx, titleIdx)) continue
    const serial = serialIdx >= 0 ? textFromHtml(cells[serialIdx] || '').replace(/\s+/g, '') : ''
    const code = displayGbCode(cells[codeIdx])
    const title = samrNameFromCell(cells[titleIdx]).replace(/\s+/g, ' ').trim()
    if (!code || !title) continue
    const replaceCodes = replaceIdx >= 0 ? normalizedReplaceText(cells[replaceIdx]) : ''
    const effectiveDate = effectiveIdx >= 0 ? dayString(cells[effectiveIdx]) : ''
    const issuedDate = issueIdx >= 0 ? dayString(cells[issueIdx]) : ''
    rows.push({
      serial: serial || String(rows.length + 1),
      code,
      title,
      replaceCodes,
      effectiveDate,
      issuedDate,
    })
  }
  return { tableFound: true, skippedReason: '', headers, rows }
}

/**
 * Parse a MOHURD engineering-construction announcement detail page.
 * Returns null when the page does not describe a GB 50xxx / GB/T 50xxx standard.
 */
export function parseMohurdDetailHtml(html, listItem) {
  const source = String(html ?? '')
  const meta = new Map()
  for (const m of source.matchAll(/<span[^>]*class=["'][^"']*title[^"']*["'][^>]*>([\s\S]*?)<\/span>\s*<p[^>]*class=["'][^"']*text[^"']*["'][^>]*>([\s\S]*?)<\/p>/gi)) {
    const key = textFromHtml(m[1]).replace(/[\s：:]/g, '')
    if (key) meta.set(key, textFromHtml(m[2]).replace(/\s+/g, ' ').trim())
  }
  const contentStart = source.search(/<div[^>]*class=["'][^"']*editor-content["'][^>]*>/i)
  if (contentStart < 0) return null
  const tagEnd = source.indexOf('>', contentStart)
  const tail = source.slice(tagEnd + 1)
  const stopAt = tail.search(/<div[^>]*class=["'][^"']*(?:editorContent-download|editorContent-tool)["']/i)
  const contentHtml = stopAt >= 0 ? tail.slice(0, stopAt) : tail
  const content = textFromHtml(contentHtml).replace(/\s+/g, ' ').trim()
  if (!content) return null
  const compact = content.replace(/\s+/g, '')
  const codes = extractStandardCodes(content)
  const code = codes.find(c => /^GB(?:\/T|\/Z)?\s+5\d{4}(?:\.\d+)?-/.test(c)) || codes[0] || ''
  if (!code) return null

  const rawTitle = textFromHtml(listItem?.title || '').replace(/\s+/g, ' ').trim()
  const titleFromList = /《([^》]+)》/.exec(rawTitle)?.[1]?.replace(/\s+/g, ' ').trim() || ''
  const mainNameMatch = /现批准(?:国家标准)?(《[^》]+》)/.exec(content) || /《([^》]+)》/.exec(content)
  let title = mainNameMatch ? mainNameMatch[1].replace(/^《|》$/g, '').replace(/\s+/g, ' ').trim() : titleFromList
  const renamed = /标准名称修改为《([^》]+)》/.exec(content)
  if (renamed) title = renamed[1].replace(/\s+/g, ' ').trim()

  const fragments = content.split(/[。；;]/).filter(part => /废止|代替/.test(part))
  const replacements = []
  for (const fragment of fragments) {
    for (const candidate of extractStandardCodes(fragment)) {
      if (candidate !== code && !replacements.includes(candidate)) replacements.push(candidate)
    }
  }
  const isAbolished = /废止/.test(rawTitle) || /废止/.test(listItem?.title || '')
  const isLocalRevision = /局部修订/.test(content) || /局部修订/.test(rawTitle)
  const changeType = isAbolished ? 'abolished' : (replacements.length > 0 || isLocalRevision ? 'revised' : 'new')
  const eventDate = dayMs(listItem?.date) || dayMs(meta.get('发文日期')) || 0
  const documentDate = dayMs(meta.get('发文日期')) || null
  const issuedAt = eventDate || documentDate
  const effectiveAt = dayMs(meta.get('实施日期')) || null
  const detailPath = (() => {
    try { return new URL(listItem?.href || '', MOHURD_ORIGIN).pathname } catch { return listItem?.href || '' }
  })()
  return {
    pk: `mohurd:${detailPath}`,
    code,
    title: title || titleFromList,
    changeType,
    replaceCodes: replacements.join('、'),
    issuedAt,
    documentDate,
    effectiveAt,
    eventDate,
    eventDay: localDay(eventDate),
    department: meta.get('发文单位') || '住房城乡建设部',
    publishDept: meta.get('发文单位') || '住房城乡建设部',
    noticeCode: meta.get('文号') || '',
    detailUrl: new URL(listItem?.href || detailPath, MOHURD_ORIGIN).href,
    source: 'mohurd',
    sourceName: '工程建设国标',
    disciplines: localDisciplineOf(title || titleFromList),
    verified: null,
    filedAt: null,
    repealedAt: null,
  }
}

function samrNoticeAbolished(notice) {
  return /废止/.test(`${notice?.content || ''} ${notice?.content2 || ''}`)
}

function buildSamrItem(notice, row) {
  const eventDate = dayMs(notice.noticeDate) || 0
  const issuedAt = dayMs(row.issuedDate) || eventDate || null
  const effectiveAt = dayMs(row.effectiveDate) || null
  const abolished = samrNoticeAbolished(notice)
  const changeType = abolished ? 'abolished' : (row.replaceCodes || /局部修订/.test(notice.content || '') ? 'revised' : 'new')
  return {
    pk: `gb:${notice.aesId}:${row.serial}`,
    code: row.code,
    title: row.title,
    changeType,
    replaceCodes: row.replaceCodes,
    issuedAt,
    effectiveAt,
    filedAt: null,
    repealedAt: abolished ? eventDate : null,
    eventDate,
    eventDay: localDay(eventDate),
    department: textFromHtml(notice.publishDept || '').replace(/\s+/g, ' ').trim(),
    publishDept: textFromHtml(notice.publishDept || '').replace(/\s+/g, ' ').trim(),
    noticeCode: String(notice.code || '').replace(/\s+/g, ' ').trim(),
    detailUrl: `${SAMR_DETAIL_URL}?id=${encodeURIComponent(notice.aesId)}`,
    source: 'gb',
    sourceName: '国家标准',
    disciplines: localDisciplineOf(row.title),
    verified: null,
  }
}

/** Local JSON cache of parsed announcement detail pages. */
export function getGbNoticeCachePath() {
  return path.join(getDshHome(), 'plugin-data', 'standard-updates', 'gb-notice-cache.json')
}

async function readNoticeCache(file) {
  try {
    const parsed = JSON.parse(await fs.readFile(file, 'utf8'))
    if (parsed && parsed.schemaVersion === CACHE_SCHEMA_VERSION && parsed.samr && typeof parsed.samr === 'object' && parsed.mohurd && typeof parsed.mohurd === 'object') {
      return parsed
    }
  } catch { /* missing/corrupt cache: rebuild what is needed */ }
  return { schemaVersion: CACHE_SCHEMA_VERSION, updatedAt: null, samr: {}, mohurd: {} }
}

async function writeNoticeCache(file, cache) {
  cache.updatedAt = new Date().toISOString()
  const dir = path.dirname(file)
  const temp = `${file}.${process.pid}.${Date.now()}.tmp`
  try {
    await fs.mkdir(dir, { recursive: true })
    await fs.writeFile(temp, JSON.stringify(cache), { encoding: 'utf8', flag: 'wx' })
    await fs.rename(temp, file)
  } catch {
    try { await fs.unlink(temp) } catch { /* temp may not exist */ }
  }
}

async function fetchSamrSource(context) {
  const { coverageFrom, deadlineAt, signal, requestTimeoutMs, cache } = context
  const startedAt = Date.now()
  const warnings = []
  let announcements = []
  let listPartialError = ''
  let pages = 0
  try {
    for (let page = 1; page <= 20; page += 1) {
      const url = `${SAMR_LIST_URL}?page=${page}&temp=noctemp&count=20`
      let list
      try {
        list = JSON.parse(await fetchText(url, { deadlineAt, requestTimeoutMs, signal }, { retries: 1 }))
      } catch (error) {
        if (page === 1) throw error
        listPartialError = snippetError(error)
        break
      }
      if (!Array.isArray(list)) throw new Error('国家标准公告列表响应不是数组')
      if (list.length === 0) break
      pages = page
      const selected = list.filter(notice => (notice.noticeDate || '') >= coverageFrom)
      announcements.push(...selected)
      if (list.every(notice => (notice.noticeDate || '') < coverageFrom)) break
      if (list.some(notice => (notice.noticeDate || '') < coverageFrom)) break
    }
    if (listPartialError) warnings.push({ source: 'gb', message: `国家标准公告列表部分页读取失败：${listPartialError}` })
    const seen = new Set()
    announcements = announcements.filter(notice => {
      if (!notice || typeof notice.aesId !== 'string' || seen.has(notice.aesId)) return false
      seen.add(notice.aesId)
      return true
    })
    const eligible = announcements.filter(notice => !/外文版|英文版|标准样品|国家标准样品/.test(`${notice.content || ''} ${notice.content2 || ''}`))
    let networkFetches = 0
    let cacheHits = 0
    let detailFailures = 0
    let noTable = 0
    let rawRows = 0
    const detailErrors = []
    const kept = []
    await mapLimit(eligible, SAMR_CONCURRENCY, async (notice) => {
      let entry = cache.samr[notice.aesId]
      if (!entry || entry.noticeDate !== notice.noticeDate || entry.parserVersion !== CACHE_SCHEMA_VERSION) {
        try {
          const html = await fetchText(`${SAMR_DETAIL_URL}?id=${encodeURIComponent(notice.aesId)}`, { deadlineAt, requestTimeoutMs, signal }, { retries: 1 })
          const parsed = parseSamrDetailHtml(html, notice)
          const relevant = parsed.rows.filter(row => SAMR_ENERGY_TITLE.test(row.title.replace(/\s+/g, '')))
          entry = {
            parserVersion: CACHE_SCHEMA_VERSION,
            noticeDate: notice.noticeDate,
            checkedAt: new Date().toISOString(),
            skippedReason: parsed.skippedReason || '',
            rawRows: parsed.rows.length,
            rows: relevant,
          }
          cache.samr[notice.aesId] = entry
          networkFetches += 1
        } catch (error) {
          detailFailures += 1
          detailErrors.push(`${notice.code} ${snippetError(error)}`)
          return
        }
      } else {
        cacheHits += 1
      }
      if (entry.skippedReason || !Array.isArray(entry.rows)) {
        if (entry.skippedReason === 'no-table' || entry.skippedReason === 'foreign') noTable += 1
        return
      }
      rawRows += entry.rawRows || entry.rows.length
      for (const row of entry.rows) {
        if (!row || !row.code || !row.title) continue
        kept.push(buildSamrItem(notice, row))
      }
    })
    if (detailFailures > 0) warnings.push({ source: 'gb', message: `国家标准公告详情读取失败 ${detailFailures} 个（相关标准可能缺失）：${detailErrors.slice(0, 3).join('；')}${detailErrors.length > 3 ? ' 等' : ''}` })
    return {
      items: kept,
      warnings,
      status: {
        id: 'gb', source: 'gb', name: '国家标准', ok: true,
        count: kept.length,
        durationMs: Date.now() - startedAt,
        error: null,
        partial: detailFailures > 0 || !!listPartialError,
        coverageFrom,
        page: SAMR_ORIGIN,
        announcements: eligible.length,
        announcementsScanned: announcements.length,
        detailFailures,
        noTable,
        rawRows,
        pages,
        fetches: networkFetches,
        cacheHits,
        skippedForeignOrSample: announcements.length - eligible.length,
      },
    }
  } catch (error) {
    const message = snippetError(error)
    warnings.push({ source: 'gb', message: `国家标准来源失败：${message}` })
    return {
      items: [],
      warnings,
      status: {
        id: 'gb', source: 'gb', name: '国家标准', ok: false, count: 0, durationMs: Date.now() - startedAt,
        error: message, coverageFrom, page: SAMR_ORIGIN, pages, announcements: announcements.length,
      },
    }
  }
}

function isMohurdCandidate(notice, coverageFrom) {
  const title = String(notice.title || '').replace(/\s+/g, '')
  if ((notice.date || '') < coverageFrom) return false
  if (/英文版|外文版|标准样品/.test(title)) return false
  if (title.includes('行业标准')) return false
  if (!title.includes('国家标准') && !title.includes('工程建设标准')) return false
  return MOHURD_ENERGY_TITLE.test(title)
}

async function fetchMohurdSource(context) {
  const { coverageFrom, deadlineAt, signal, requestTimeoutMs, cache } = context
  const startedAt = Date.now()
  const warnings = []
  let listItems = []
  let listPartialError = ''
  let pages = 0
  let totalAvailable = null
  try {
    for (let page = 1; page <= 12; page += 1) {
      let response
      try {
        response = JSON.parse(await fetchText(buildMohurdListUrl(page, 20), { deadlineAt, requestTimeoutMs, signal, headers: { Accept: 'application/json, text/plain, */*', Referer: MOHURD_PAGE } }, { retries: 1 }))
      } catch (error) {
        if (page === 1) throw error
        listPartialError = snippetError(error)
        break
      }
      const html = response && response.data && typeof response.data.html === 'string' ? response.data.html : ''
      if (!html) throw new Error('住建部标准公告列表响应缺少 data.html')
      const parsed = parseMohurdListHtml(html)
      if (parsed.count !== null) totalAvailable = parsed.count
      if (parsed.items.length === 0) break
      pages = page
      listItems.push(...parsed.items)
      if (parsed.items.every(item => item.date < coverageFrom)) break
      if (parsed.items.some(item => item.date < coverageFrom)) break
    }
    if (listPartialError) warnings.push({ source: 'mohurd', message: `住建部标准公告列表部分页读取失败：${listPartialError}` })
    const seen = new Set()
    listItems = listItems.filter(item => {
      const key = item.href
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    const candidates = listItems.filter(item => isMohurdCandidate(item, coverageFrom))
    let networkFetches = 0
    let cacheHits = 0
    let detailFailures = 0
    let invalidDetails = 0
    const detailErrors = []
    const kept = []
    await mapLimit(candidates, MOHURD_CONCURRENCY, async (item) => {
      const key = item.href
      let entry = cache.mohurd[key]
      if (!entry || entry.date !== item.date || entry.parserVersion !== CACHE_SCHEMA_VERSION) {
        try {
          const html = await fetchText(new URL(item.href, MOHURD_ORIGIN).href, { deadlineAt, requestTimeoutMs, signal }, { retries: 1 })
          const parsed = parseMohurdDetailHtml(html, item)
          if (!parsed) {
            invalidDetails += 1
            return
          }
          entry = { parserVersion: CACHE_SCHEMA_VERSION, date: item.date, checkedAt: new Date().toISOString(), parsed }
          cache.mohurd[key] = entry
          networkFetches += 1
        } catch (error) {
          detailFailures += 1
          detailErrors.push(`${item.date} ${item.title.slice(0, 40)} ${snippetError(error)}`)
          return
        }
      } else {
        cacheHits += 1
      }
      if (!entry.parsed) return
      const parsed = entry.parsed
      kept.push({
        ...parsed,
        eventDate: dayMs(item.date) || parsed.eventDate || 0,
        eventDay: localDay(dayMs(item.date) || parsed.eventDate || 0),
        issuedAt: dayMs(item.date) || parsed.issuedAt,
      })
    })
    if (detailFailures > 0) warnings.push({ source: 'mohurd', message: `住建部工程建设国标公告详情读取失败 ${detailFailures} 个（相关标准可能缺失）：${detailErrors.slice(0, 3).join('；')}${detailErrors.length > 3 ? ' 等' : ''}` })
    return {
      items: kept,
      warnings,
      status: {
        id: 'mohurd', source: 'mohurd', name: '工程建设国标', ok: true,
        count: kept.length,
        durationMs: Date.now() - startedAt,
        error: null,
        partial: detailFailures > 0 || !!listPartialError,
        coverageFrom,
        page: MOHURD_PAGE,
        announcements: candidates.length,
        announcementsScanned: listItems.length,
        detailFailures,
        invalidDetails,
        totalAvailable,
        pages,
        fetches: networkFetches,
        cacheHits,
      },
    }
  } catch (error) {
    const message = snippetError(error)
    warnings.push({ source: 'mohurd', message: `住建部工程建设国标来源失败：${message}` })
    return {
      items: [],
      warnings,
      status: {
        id: 'mohurd', source: 'mohurd', name: '工程建设国标', ok: false, count: 0, durationMs: Date.now() - startedAt,
        error: message, coverageFrom, page: MOHURD_PAGE, pages, announcements: listItems.length,
      },
    }
  }
}

/**
 * Fetch both national-standard announcement sources in parallel.  Each source
 * reports its own status and failures; a failure of one never discards the
 * other.  Never throws for network/parse failures of a source.
 *
 * @param {{ deadlineMs?: number, requestTimeoutMs?: number, coverageFrom?: string, cacheFile?: string, signal?: AbortSignal }} [options]
 */
export async function fetchNationalSources(options = {}) {
  const coverageFrom = typeof options.coverageFrom === 'string' && options.coverageFrom
    ? options.coverageFrom
    : GB_COVERAGE_FROM
  const deadlineMs = Number.isFinite(options.deadlineMs) && options.deadlineMs > 0
    ? options.deadlineMs
    : GB_SNAPSHOT_DEADLINE_MS
  const requestTimeoutMs = Number.isFinite(options.requestTimeoutMs) && options.requestTimeoutMs > 0
    ? options.requestTimeoutMs
    : GB_REQUEST_TIMEOUT_MS
  const deadlineAt = Date.now() + deadlineMs
  const cacheFile = options.cacheFile || getGbNoticeCachePath()
  const cache = await readNoticeCache(cacheFile)
  const context = { coverageFrom, deadlineAt, requestTimeoutMs, signal: options.signal, cache }
  const [gbResult, mohurdResult] = await Promise.all([
    fetchSamrSource(context),
    fetchMohurdSource(context),
  ])
  await writeNoticeCache(cacheFile, cache)
  return {
    items: [...gbResult.items, ...mohurdResult.items],
    sources: [gbResult.status, mohurdResult.status],
    warnings: [...gbResult.warnings, ...mohurdResult.warnings],
    coverageFrom,
    deadlineHit: Date.now() >= deadlineAt,
  }
}
