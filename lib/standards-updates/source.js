/**
 * Read-only public-standard aggregation for the New energy standards update panel.
 *
 * The only data source is the official Industry Standards Information Service
 * Platform (全国标准信息公共服务平台 · 行业标准信息服务平台, hbba.sacinfo.org.cn),
 * which is operated for SAMR.  It exposes a search endpoint used by its own
 * standards list page.  We query a small, fixed vocabulary covering wind, solar
 * and storage standards and then keep only records issued by the energy
 * authorities whose titles are in the new-energy-engineering scope.
 */

import { fetchNationalSources, GB_COVERAGE_FROM, GB_SNAPSHOT_DEADLINE_MS } from './gb-source.js'

const BASE = 'https://hbba.sacinfo.org.cn'

/** Fixed public search vocabulary for the scope of this platform. */
export const QUERY_TERMS = ['光伏', '风电', '风力发电', '储能', '抽水蓄能', '光热', '新能源']

/** Authorities whose standards cover energy/power engineering in this scope. */
export const AUTHORITIES = new Set(['国家能源局', '国家发展和改革委员会'])

/** New-energy engineering title filter; keeps the data scope bounded. */
const ENERGY_TITLE = /光伏|风电|风电场|风力发电|储能|蓄能|光热|新能源/

const ELECTRICAL = /(电气|电气设备|电力|变电|配电|输电|电缆|导线|架空|防雷|接地|继电保护|自动化|通信|监控|并网|接入|逆变|电池|照明|机组|电机|风机|组件|逆变器|汇集|升压|无功|电压|短路|绝缘|储能系统|储能电站|充电|电能质量|一次调频|故障穿越|设备安装|集电线路|电化学)/

const CIVIL = /(土建|建筑|结构|基础|桩|地基|岩土|地质|勘察|勘测|混凝土|钢结构|防腐|抗震|荷载|塔架|塔筒|支架|施工|安装|防火|消防|暖通|给排水|总图|道路|场地|基坑|边坡|水土保持|生态|沙戈荒|石漠化|工期|定额|水库|闸门|启闭机|隧洞|坝|厂房|库盆|库址|矿坑|开关站|出线场|概算|投资|费用|经济|档案|归档)/

export const SOURCE_PAGE = `${BASE}/stdList`
export const SOURCE_NAME = '全国标准信息公共服务平台 · 行业标准信息服务平台'
export const SOURCE_NAME_EN = 'National public standards service platform · Industry standards'

const WEB_HEADERS = {
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36 DSH-standard-updates',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.6',
}

/**
 * Calendar day in China Standard Time, the time zone used for the daily groups.
 * @param {number} ms epoch milliseconds
 * @returns {string} YYYY-MM-DD
 */
export function beijingDay(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return ''
  return new Date(ms + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/**
 * Normalize an epoch-ms value to a stable YYYY-MM-DD string.
 * @param {unknown} value
 * @returns {string}
 */
export function dayOf(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? beijingDay(value) : ''
}

/**
 * Classify one title into the panel's search disciplines.  This is deliberately
 * a transparent title-keyword classification, not an official discipline
 * assignment: the platform shows the caveat beside every discipline chip.
 * @param {string} title
 * @returns {string[]} electrical | civil | general
 */
export function disciplineOf(title) {
  const result = []
  if (ELECTRICAL.test(title)) result.push('electrical')
  if (CIVIL.test(title)) result.push('civil')
  if (result.length === 0) result.push('general')
  return result
}

/**
 * Is a "revised standard" field a real replacement reference?
 * @param {unknown} value
 * @returns {boolean}
 */
export function hasReplacement(value) {
  if (typeof value !== 'string') return false
  const text = value.replace(/[\s\u3000]+/g, ' ').replace(/[。．.]/g, '').trim()
  if (text === '') return false
  return !/^(无|无替代|无替代标准|\/|—+|-+|0|null|undefined)$/.test(text)
}

/**
 * Normalize one record returned by stdQueryList.
 * @param {Record<string, unknown>} raw
 * @param {Record<string, any>} verifiedItems
 */
export function normalizeRecord(raw, verifiedItems = {}) {
  if (!raw || typeof raw !== 'object') return null
  const pk = typeof raw.pk === 'string' ? raw.pk : ''
  const code = typeof raw.code === 'string' ? raw.code.trim() : ''
  const title = typeof raw.chName === 'string' ? raw.chName.replace(/\s+/g, ' ').trim() : ''
  if (!pk || !code || !title) return null

  const abolished = raw.status === '废止'
  const revised = !abolished && hasReplacement(raw.reviseStdCodes)
  const changeType = abolished ? 'abolished' : revised ? 'revised' : 'new'

  const issuedAt = numberOrNull(raw.issueDate)
  const effectiveAt = numberOrNull(raw.actDate)
  const filedAt = numberOrNull(raw.recordDate)
  const repealedAt = numberOrNull(raw.fzDate)
  const eventDate = abolished
    ? (repealedAt ?? filedAt ?? issuedAt ?? effectiveAt ?? 0)
    : (filedAt ?? issuedAt ?? effectiveAt ?? 0)

  const verified = verifiedItems[pk]
  return {
    pk,
    code,
    title,
    changeType,
    status: typeof raw.status === 'string' ? raw.status : '',
    industry: typeof raw.industry === 'string' ? raw.industry : '',
    department: typeof raw.chargeDept === 'string' ? raw.chargeDept : '',
    recordNo: typeof raw.recordNo === 'string' ? raw.recordNo.trim() : '',
    replaceCodes: typeof raw.reviseStdCodes === 'string' && hasReplacement(raw.reviseStdCodes)
      ? raw.reviseStdCodes.replace(/\s+/g, ' ').trim()
      : '',
    disciplines: disciplineOf(title),
    issuedAt,
    effectiveAt,
    filedAt,
    repealedAt,
    eventDate,
    eventDay: dayOf(eventDate),
    detailUrl: `${BASE}/stdDetail/${pk}`,
    onlineUrl: `${BASE}/portal/online/${pk}`,
    source: 'hbba',
    sourceName: '行业标准',
    verified: verified ?? null,
  }
}

function numberOrNull(value) {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : null
}

/** Default total budget for all seven searches, and for one HTTP request. */
export const SNAPSHOT_DEADLINE_MS = 30000
export const QUERY_REQUEST_TIMEOUT_MS = 10000

async function fetchWithTimeout(url, init, timeoutMs, outerSignal) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  const signal = outerSignal ? AbortSignal.any([outerSignal, timeoutSignal]) : timeoutSignal
  return fetch(url, { ...init, signal })
}

async function fetchQuery(term, signal, requestTimeoutMs) {
  const records = []
  let pages = 1
  let page = 1
  let total = 0
  while (page <= pages && page <= 20) {
    if (signal?.aborted) throw signal.reason instanceof Error ? signal.reason : new Error('aborted')
    const body = new URLSearchParams({
      current: String(page),
      size: '100',
      key: term,
      ministry: '',
      industry: '',
      pubdate: '',
      date: '',
      status: '',
    }).toString()
    const response = await fetchWithTimeout(`${BASE}/stdQueryList`, {
      method: 'POST',
      headers: {
        ...WEB_HEADERS,
        'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
        'X-Requested-With': 'XMLHttpRequest',
        Referer: `${BASE}/stdList`,
      },
      body,
    }, requestTimeoutMs, signal)
    if (!response.ok) throw new Error(`HTTP ${response.status}`)
    const data = await response.json()
    if (!data || !Array.isArray(data.records)) throw new Error('unexpected response shape')
    records.push(...data.records)
    total = Number(data.total) || records.length
    pages = Math.max(1, Number(data.pages) || 1)
    if (data.records.length === 0) break
    page += 1
  }
  return { records, total }
}

function messageOf(error) {
  if (error && typeof error === 'object' && 'message' in error) return String(error.message)
  return String(error)
}

function queryErrorMessage(error, deadlineHit) {
  if (deadlineHit) return '总查询时限内未完成'
  if (error && typeof error === 'object' && 'name' in error && error.name === 'TimeoutError') return '请求超时'
  return messageOf(error)
}

/**
 * Fetch and normalize a daily snapshot from the official public platform.
 * All seven terms are queried concurrently under one total deadline. Individual
 * query failures or the deadline are reported in warnings; the snapshot still
 * contains whatever queries succeeded. If no query succeeds, the call throws.
 * @param {Record<string, any>} verifiedItems
 * @param {AbortSignal} [signal]
 * @param {{ deadlineMs?: number, requestTimeoutMs?: number }} [options]
 */
export async function fetchHbbaSnapshot(verifiedItems = {}, signal, options = {}) {
  const startedAt = Date.now()
  const deadlineMs = Number.isFinite(options.deadlineMs) && options.deadlineMs > 0
    ? options.deadlineMs
    : SNAPSHOT_DEADLINE_MS
  const requestTimeoutMs = Number.isFinite(options.requestTimeoutMs) && options.requestTimeoutMs > 0
    ? options.requestTimeoutMs
    : QUERY_REQUEST_TIMEOUT_MS
  const deadlineAt = startedAt + deadlineMs
  const deadlineController = new AbortController()
  let deadlineHit = false
  const deadlineTimer = setTimeout(() => {
    deadlineHit = true
    deadlineController.abort(new Error(`总查询时限 ${Math.round(deadlineMs / 1000)} 秒已到`))
  }, deadlineMs)
  const outerSignal = signal ? AbortSignal.any([signal, deadlineController.signal]) : deadlineController.signal

  const warnings = []
  const merged = new Map()
  let successCount = 0
  const sources = []

  try {
    const outcomes = await Promise.all(QUERY_TERMS.map(async (term) => {
      let lastError
      for (let attempt = 0; attempt < 2; attempt += 1) {
        try {
          return { term, outcome: await fetchQuery(term, outerSignal, requestTimeoutMs) }
        } catch (error) {
          lastError = error
          if (outerSignal.aborted) break
          if (attempt === 0) {
            const pause = Math.min(500, Math.max(0, deadlineAt - Date.now() - 200))
            if (pause > 0) await new Promise(resolve => setTimeout(resolve, pause))
          }
        }
      }
      return { term, error: lastError }
    }))

    for (const result of outcomes) {
      if (!result.outcome) {
        warnings.push({ term: result.term, message: queryErrorMessage(result.error, deadlineHit) })
        sources.push({ term: result.term, ok: false, total: 0, kept: 0 })
        continue
      }
      const outcome = result.outcome
      successCount += 1
      let kept = 0
      for (const record of outcome.records) {
        if (!record || typeof record !== 'object') continue
        if (!AUTHORITIES.has(record.chargeDept)) continue
        if (typeof record.chName !== 'string' || !ENERGY_TITLE.test(record.chName)) continue
        const normalized = normalizeRecord(record, verifiedItems)
        if (!normalized) continue
        if (!merged.has(normalized.pk)) kept += 1
        merged.set(normalized.pk, normalized)
      }
      sources.push({ term: result.term, ok: true, total: outcome.total, kept })
    }
  } finally {
    clearTimeout(deadlineTimer)
  }

  if (successCount === 0) {
    throw new Error(deadlineHit ? '公开标准信息源查询超时' : '公开标准信息源暂时不可达')
  }

  const items = [...merged.values()].sort((a, b) => {
    if (b.eventDate !== a.eventDate) return b.eventDate - a.eventDate
    return a.code.localeCompare(b.code, 'zh-Hans-CN')
  })

  return {
    schemaVersion: 1,
    generatedAt: new Date().toISOString(),
    generatedDay: beijingDay(Date.now()),
    today: beijingDay(Date.now()),
    durationMs: Date.now() - startedAt,
    deadlineMs,
    requestTimeoutMs,
    deadlineHit,
    source: { name: SOURCE_NAME, nameEn: SOURCE_NAME_EN, page: SOURCE_PAGE },
    queryTerms: QUERY_TERMS,
    authorities: [...AUTHORITIES],
    warnings,
    sources,
    totalQueries: QUERY_TERMS.length,
    successfulQueries: successCount,
    total: items.length,
    items,
  }
}

/**
 * Fetch and merge all three official sources: hbba industry standards (the
 * existing seven-term query), SAMR national-standard announcements and MOHURD
 * engineering-construction national-standard announcements.
 *
 * The sources run concurrently.  A failure or timeout of one source is
 * reported as a warning and never discards items from another source.  The
 * call only throws when every source failed.
 *
 * @param {Record<string, any>} verifiedItems
 * @param {AbortSignal} [signal]
 * @param {{ deadlineMs?: number, requestTimeoutMs?: number, nationalDeadlineMs?: number, coverageFrom?: string, gbCacheFile?: string }} [options]
 */
export async function fetchSnapshot(verifiedItems = {}, signal, options = {}) {
  const startedAt = Date.now()
  const deadlineMs = Number.isFinite(options.deadlineMs) && options.deadlineMs > 0
    ? options.deadlineMs
    : SNAPSHOT_DEADLINE_MS
  const requestTimeoutMs = Number.isFinite(options.requestTimeoutMs) && options.requestTimeoutMs > 0
    ? options.requestTimeoutMs
    : QUERY_REQUEST_TIMEOUT_MS
  const coverageFrom = typeof options.coverageFrom === 'string' && options.coverageFrom
    ? options.coverageFrom
    : GB_COVERAGE_FROM
  const nationalDeadlineMs = Number.isFinite(options.nationalDeadlineMs) && options.nationalDeadlineMs > 0
    ? options.nationalDeadlineMs
    : Math.min(deadlineMs, GB_SNAPSHOT_DEADLINE_MS)

  const [hbbaResult, nationalResult] = await Promise.allSettled([
    fetchHbbaSnapshot(verifiedItems, signal, { deadlineMs, requestTimeoutMs }),
    fetchNationalSources({
      deadlineMs: nationalDeadlineMs,
      requestTimeoutMs: Number.isFinite(options.gbRequestTimeoutMs) && options.gbRequestTimeoutMs > 0 ? options.gbRequestTimeoutMs : undefined,
      coverageFrom,
      cacheFile: options.gbCacheFile,
      signal,
    }),
  ])

  const warnings = []
  const rawItems = []
  let hbbaSnapshot = null
  let hbbaError = null
  if (hbbaResult.status === 'fulfilled') {
    hbbaSnapshot = hbbaResult.value
    rawItems.push(...(hbbaSnapshot.items || []))
    warnings.push(...(hbbaSnapshot.warnings || []))
  } else {
    hbbaError = messageOf(hbbaResult.reason)
    warnings.push({ source: 'hbba', message: `行业标准来源失败：${hbbaError}` })
  }

  let national = null
  let nationalError = null
  if (nationalResult.status === 'fulfilled') {
    national = nationalResult.value
    rawItems.push(...(national.items || []))
    warnings.push(...(national.warnings || []))
  } else {
    nationalError = messageOf(nationalResult.reason)
    warnings.push({ source: 'national', message: `国家标准公告源失败：${nationalError}` })
  }

  let hbbaStatus
  if (hbbaSnapshot) {
    const hbbaItems = hbbaSnapshot.items || []
    const termWarnings = (hbbaSnapshot.warnings || []).filter(w => w && w.term && w.term !== '*')
    hbbaStatus = {
      id: 'hbba', source: 'hbba', name: '行业标准',
      ok: true,
      count: hbbaItems.length,
      durationMs: hbbaSnapshot.durationMs,
      error: null,
      partial: termWarnings.length > 0,
      coverageFrom: null,
      page: hbbaSnapshot.source && hbbaSnapshot.source.page ? hbbaSnapshot.source.page : SOURCE_PAGE,
      queries: hbbaSnapshot.sources || [],
    }
  } else {
    hbbaStatus = {
      id: 'hbba', source: 'hbba', name: '行业标准',
      ok: false, count: 0, durationMs: Date.now() - startedAt,
      error: hbbaError || '行业标准来源查询失败', coverageFrom: null, page: SOURCE_PAGE,
    }
  }

  const nationalSources = national && Array.isArray(national.sources)
    ? national.sources
    : [
      { id: 'gb', source: 'gb', name: '国家标准', ok: false, count: 0, durationMs: Date.now() - startedAt, error: nationalError || '国家标准公告源不可用', coverageFrom },
      { id: 'mohurd', source: 'mohurd', name: '工程建设国标', ok: false, count: 0, durationMs: Date.now() - startedAt, error: nationalError || '住建部工程建设国标公告源不可用', coverageFrom },
    ]
  const sourceStatuses = [hbbaStatus, ...nationalSources]

  if (!sourceStatuses.some(source => source.ok)) {
    const detail = sourceStatuses.map(source => `${source.id}: ${source.error || 'failed'}`).join('; ')
    throw new Error(`所有公开标准来源暂时不可用（${detail}）`)
  }

  const merged = new Map()
  let mergedDuplicates = 0
  for (const item of rawItems) {
    if (!item || !item.pk) continue
    if (merged.has(item.pk)) {
      mergedDuplicates += 1
      continue
    }
    merged.set(item.pk, item)
  }
  const items = [...merged.values()].sort((a, b) => {
    if (b.eventDate !== a.eventDate) return b.eventDate - a.eventDate
    return String(a.code).localeCompare(String(b.code), 'zh-Hans-CN')
  })
  for (const source of sourceStatuses) {
    const id = source.source || source.id
    source.count = items.filter(item => (item.source || 'hbba') === id).length
  }

  const generatedAt = new Date().toISOString()
  const day = beijingDay(Date.now())
  return {
    schemaVersion: 2,
    generatedAt,
    generatedDay: day,
    today: day,
    durationMs: Date.now() - startedAt,
    deadlineMs,
    requestTimeoutMs,
    deadlineHit: !!(hbbaSnapshot?.deadlineHit || national?.deadlineHit),
    source: hbbaSnapshot?.source || { name: SOURCE_NAME, nameEn: SOURCE_NAME_EN, page: SOURCE_PAGE },
    queryTerms: QUERY_TERMS,
    authorities: [...AUTHORITIES],
    queryStatuses: hbbaSnapshot?.sources || [],
    warnings,
    sources: sourceStatuses,
    coverageFrom: national?.coverageFrom || coverageFrom,
    mergedDuplicates,
    totalQueries: QUERY_TERMS.length,
    successfulQueries: hbbaSnapshot?.successfulQueries || 0,
    total: items.length,
    items,
  }
}

/**
 * Decode the few entities used by the official detail page and strip markup.
 * @param {string} html
 * @returns {string}
 */
function textOf(html) {
  return html
    .replace(/<script\b[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[\s\S]*?<\/style>/gi, ' ')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|li|h\d|dt|dd|tr)>/gi, '\n')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0*39;|&apos;/g, "'")
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/[ \t\f\v\u00a0]+/g, ' ')
    .replace(/\s*\n\s*/g, '\n')
    .trim()
}

function fieldFromDetail(html, heading) {
  const marker = html.search(new RegExp(`<h2[^>]*class=["'][^"']*title-text[^"']*["'][^>]*>\\s*${heading}\\s*</h2>`))
  if (marker < 0) return ''
  const start = html.indexOf('</h2>', marker)
  if (start < 0) return ''
  const rest = html.slice(start + 5)
  const nextHeading = rest.search(/<div[^>]*class=["'][^"']*para-title[^"']*["']/i)
  const scopeEnd = nextHeading >= 0 ? nextHeading : rest.length
  return textOf(rest.slice(0, scopeEnd)).replace(/\s*\n+\s*/g, ' ').trim()
}

/**
 * Extract the official detail fields from an hbba stdDetail page.
 * @param {string} html
 * @param {string} pk
 */
export function parseDetailHtml(html, pk) {
  const pairs = new Map()
  const pairPattern = /<dt[^>]*class=["'][^"']*basicInfo-item name[^"']*["'][^>]*>([\s\S]*?)<\/dt>\s*<dd[^>]*class=["'][^"']*basicInfo-item value[^"']*["'][^>]*>([\s\S]*?)<\/dd>/gi
  let match
  while ((match = pairPattern.exec(html)) !== null) {
    const key = textOf(match[1]).replace(/\s+/g, '')
    const value = textOf(match[2]).replace(/\s+/g, ' ').trim()
    if (key) pairs.set(key, value)
  }

  const allText = textOf(html)
  const filingNo = /备案号[：:]\s*([^\s\n]+)/.exec(allText)?.[1] ?? ''
  const filingDate = /备案日期[：:]\s*(\d{4}-\d{2}-\d{2})/.exec(allText)?.[1] ?? ''
  const filingMonthly = /备案月报[：:]\s*([^\n]+)/.exec(allText)?.[1]?.trim() ?? ''

  return {
    pk,
    standardNo: pairs.get('标准号') ?? '',
    title: textOf(/<h4[^>]*>([\s\S]*?)<\/h4>/i.exec(html)?.[1] ?? ''),
    publishDate: pairs.get('发布日期') ?? '',
    implementDate: pairs.get('实施日期') ?? '',
    revisionType: pairs.get('制修订') ?? '',
    replacedStandards: pairs.get('代替标准') ?? '',
    ccs: pairs.get('中国标准分类号') ?? '',
    ics: pairs.get('国际标准分类号') ?? '',
    approver: pairs.get('批准发布部门') ?? '',
    industryClass: pairs.get('行业分类') ?? '',
    standardKind: pairs.get('标准类别') ?? '',
    filingNo,
    filingDate,
    filingMonthly,
    scope: fieldFromDetail(html, '适用范围'),
    draftingUnits: fieldFromDetail(html, '起草单位'),
    drafters: fieldFromDetail(html, '起草人'),
    fullTextAvailable: html.includes(`/portal/online/${pk}`),
    detailUrl: `${BASE}/stdDetail/${pk}`,
    onlineUrl: `${BASE}/portal/online/${pk}`,
  }
}

/**
 * Fetch and parse one official detail page.
 * @param {string} pk
 * @param {number} [timeoutMs]
 */
export async function fetchDetail(pk, timeoutMs = 15000) {
  const response = await fetchWithTimeout(`${BASE}/stdDetail/${encodeURIComponent(pk)}`, {
    headers: { ...WEB_HEADERS, Accept: 'text/html,application/xhtml+xml' },
  }, timeoutMs)
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  const html = await response.text()
  if (!html.includes('basicInfo-item')) throw new Error('unexpected detail response')
  return parseDetailHtml(html, pk)
}
