/**
 * Persistent, content-free knowledge-base ledger for the standards update UI.
 *
 * The ledger stores only metadata, normalized standard numbers and SHA-256
 * content hashes of standard Markdown.  It never stores Markdown text, never
 * sends a request other than GET, and lives under
 *   <DSH_HOME>/plugin-data/standard-updates/kb-ledger.json
 * (DSH_HOME falls back to ~/.dsh).  Writes use a same-directory temp file and
 * atomic rename.  SpecFlow itself is never modified.
 */

import crypto from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'

import {
  extractStandardCodes,
  primaryStandardCode,
} from './standard-code.js'
import {
  fetchSpecflowDocuments,
  fetchSpecflowGroups,
  fetchSpecflowMarkdown,
  getDshHome,
  probeSpecflow,
  SpecflowError,
  toSpecflowErrorInfo,
} from './specflow.js'

export const LEDGER_SCHEMA_VERSION = 1
export const DEFAULT_MARKDOWN_TIMEOUT_MS = 15000
export const DEFAULT_HASH_DEADLINE_MS = 60000
export const HASH_CONCURRENCY = 4
export const PREVIEW_MAX_CHARS = 4000

/** Resolve the single ledger file owned by this plugin. */
export function getLedgerPath() {
  return path.join(getDshHome(), 'plugin-data', 'standard-updates', 'kb-ledger.json')
}

/** @param {string} text */
export function hashText(text) {
  return crypto.createHash('sha256').update(String(text), 'utf8').digest('hex')
}

/**
 * Read the persisted ledger.  Missing or malformed files yield null so the
 * next scan can rebuild a baseline without crashing the page.
 * @param {string} [file]
 */
export async function readLedger(file = getLedgerPath()) {
  let text
  try {
    text = await fs.readFile(file, 'utf8')
  } catch (error) {
    if (error && error.code === 'ENOENT') return null
    throw error
  }
  try {
    const data = JSON.parse(text)
    if (!data || typeof data !== 'object' || data.schemaVersion !== LEDGER_SCHEMA_VERSION || !Array.isArray(data.documents)) return null
    return data
  } catch {
    return null
  }
}

/**
 * Atomically replace the ledger: write a same-directory temp file, then rename.
 * @param {object} ledger
 * @param {string} [file]
 */
export async function writeLedger(ledger, file = getLedgerPath()) {
  const dir = path.dirname(file)
  await fs.mkdir(dir, { recursive: true })
  const temp = `${file}.${process.pid}.${crypto.randomBytes(5).toString('hex')}.tmp`
  const content = JSON.stringify(ledger, null, 1)
  try {
    await fs.writeFile(temp, content, { encoding: 'utf8', flag: 'wx' })
    await fs.rename(temp, file)
  } catch (error) {
    try { await fs.unlink(temp) } catch { /* temp file may not exist */ }
    throw error
  }
}

/**
 * Fingerprint of the ledger's canonical metadata + hash content; this is what
 * the scan response calls the current/previous ledger fingerprint.
 * @param {Array<any>} documents
 */
export function ledgerFingerprint(documents) {
  const canonical = [...documents]
    .map(doc => ({
      docId: doc.docId,
      title: doc.title,
      file: doc.file,
      status: doc.status,
      updatedAt: doc.updatedAt,
      pages: doc.pages,
      chars: doc.chars,
      items: doc.items,
      groupId: doc.groupId,
      standardCode: doc.standardCode ?? null,
      contentHash: doc.contentHash ?? null,
    }))
    .sort((a, b) => String(a.docId).localeCompare(String(b.docId)))
  return hashText(JSON.stringify(canonical))
}

function finiteNumber(value) {
  const n = Number(value)
  return Number.isFinite(n) ? n : 0
}

function textField(value) {
  return typeof value === 'string' ? value : ''
}

/**
 * Convert one source document record into the metadata fields this ledger
 * keeps.  No markdown or error log is copied.
 */
export function normalizeReadyDocument(raw) {
  const docId = textField(raw.id).trim()
  if (!docId) return null
  const title = textField(raw.title).replace(/\s+/g, ' ').trim()
  const file = textField(raw.file).trim()
  const standardCode = primaryStandardCode(title, file)
  return {
    docId,
    title,
    file,
    ext: textField(raw.ext),
    status: 'ready',
    groupId: textField(raw.groupId),
    updatedAt: textField(raw.updatedAt),
    pages: finiteNumber(raw.pages),
    chars: finiteNumber(raw.chars),
    items: finiteNumber(raw.items),
    standardCode,
  }
}

function metadataChanged(prev, doc) {
  if (!prev) return false
  return prev.updatedAt !== doc.updatedAt
    || prev.pages !== doc.pages
    || prev.chars !== doc.chars
    || prev.items !== doc.items
    || prev.title !== doc.title
    || prev.file !== doc.file
    || prev.groupId !== doc.groupId
    || (prev.standardCode ?? null) !== (doc.standardCode ?? null)
}

function oldHashFor(prev) {
  return prev && typeof prev.contentHash === 'string' && prev.contentHash ? prev.contentHash : null
}

async function mapLimit(items, limit, worker) {
  const results = new Array(items.length)
  let next = 0
  async function run() {
    while (true) {
      const index = next
      next += 1
      if (index >= items.length) return
      results[index] = await worker(items[index], index)
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () => run())
  await Promise.all(workers)
  return results
}

/**
 * Summary sent to the browser (no document array, no text).
 * @param {any} ledger
 */
export function summarizeLedger(ledger) {
  if (!ledger) {
    return {
      exists: false,
      scannedAt: null,
      updatedAt: null,
      mode: null,
      baseline: false,
      fingerprint: null,
      previousFingerprint: null,
      counts: null,
      warnings: [],
    }
  }
  const last = ledger.lastScan && typeof ledger.lastScan === 'object' ? ledger.lastScan : {}
  const lastCounts = last.counts && typeof last.counts === 'object' ? last.counts : {}
  return {
    exists: true,
    scannedAt: last.scannedAt || ledger.updatedAt || null,
    updatedAt: ledger.updatedAt || null,
    mode: last.mode || null,
    baseline: !!last.baseline,
    fingerprint: ledger.fingerprint || null,
    previousFingerprint: last.previousFingerprint ?? ledger.previousFingerprint ?? null,
    counts: {
      ...(ledger.counts || {}),
      added: finiteNumber(lastCounts.added),
      contentChanged: finiteNumber(lastCounts.contentChanged),
      removed: finiteNumber(lastCounts.removed),
      unchanged: finiteNumber(lastCounts.unchanged),
      metadataChanged: finiteNumber(lastCounts.metadataChanged),
      hashFailures: finiteNumber(lastCounts.hashFailures),
    },
    warnings: Array.isArray(last.warnings) ? last.warnings : [],
    hashFailedDocs: Array.isArray(last.hashFailedDocs) ? last.hashFailedDocs : [],
  }
}

/**
 * A ledger read/write failure happens after a successful probe, so the probe
 * status alone would still say “online”. Promote that result to an explicit
 * scan failure so the page never presents old/absent ledger data as current.
 */
function markScanFailed(status, error) {
  if (status && (status.state === 'online' || status.state === 'degraded')) {
    return {
      ...status,
      state: 'scan-failed',
      scanFailure: { phase: error.phase || 'scan', code: error.code || 'scan-failed' },
      error: { ...error },
    }
  }
  return status
}

/**
 * Run one knowledge-base scan: probe, GET metadata, compare metadata with the
 * stored ledger, hash only candidates (or every standard on full rescans), save.
 *
 * @param {{ full?: boolean, timeoutMs?: number, markdownTimeoutMs?: number, hashDeadlineMs?: number }} [options]
 * @returns {Promise<{ ok: boolean, status: any, ledger: any|null, scan: any|null, error: any|null }>}
 */
export async function scanKnowledgeBase(options = {}) {
  const full = options.full === true
  const startedAtMs = Date.now()
  const startedAt = new Date(startedAtMs).toISOString()
  const ledgerFile = options.ledgerFile || getLedgerPath()

  let previous = null
  try {
    previous = await readLedger(ledgerFile)
  } catch (error) {
    const info = toSpecflowErrorInfo(error)
    const probeStatus = await probeSpecflow({ timeoutMs: options.timeoutMs, baseUrl: options.baseUrl })
    const scanError = { phase: 'ledger-read', code: info.code || 'ledger-read-failed', message: info.message || String(error) }
    return {
      ok: false,
      status: markScanFailed(probeStatus, scanError),
      ledger: null,
      scan: null,
      error: scanError,
    }
  }

  const status = await probeSpecflow({ timeoutMs: options.timeoutMs, baseUrl: options.baseUrl })
  if (!status.connected) {
    return { ok: false, status, ledger: previous, scan: null, error: null }
  }

  let rawDocuments
  try {
    rawDocuments = await fetchSpecflowDocuments(status.baseUrl, { timeoutMs: options.timeoutMs })
  } catch (error) {
    const info = toSpecflowErrorInfo(error)
    return {
      ok: false,
      status: { ...status, state: info.code, error: { ...info, phase: 'documents' } },
      ledger: previous,
      scan: null,
      error: { ...info, phase: 'documents' },
    }
  }

  const warnings = []
  let groups = null
  try {
    groups = await fetchSpecflowGroups(status.baseUrl, { timeoutMs: options.timeoutMs })
  } catch (error) {
    const info = toSpecflowErrorInfo(error)
    warnings.push({ code: 'groups-unavailable', message: `无法读取 SpecFlow 分组（${info.code}）：${info.message}` })
  }
  const groupNames = new Map()
  if (Array.isArray(groups)) {
    for (const group of groups) {
      if (group && typeof group.id === 'string' && typeof group.name === 'string') groupNames.set(group.id, group.name)
    }
  }

  const previousByDocId = new Map()
  if (previous) {
    for (const doc of previous.documents) {
      if (doc && typeof doc.docId === 'string') previousByDocId.set(doc.docId, doc)
    }
  }
  const baseline = !previous

  /** @type {Array<any>} */
  const candidates = []
  /** @type {Array<{doc:any, prev:any, isNew:boolean, changed:boolean, needsHash:boolean}>} */
  const workings = []
  const notReady = []
  const seenDocIds = new Set()
  let invalidDocuments = 0

  for (const raw of rawDocuments) {
    if (!raw || typeof raw !== 'object') { invalidDocuments += 1; continue }
    if (raw.status !== 'ready') {
      notReady.push({ docId: textField(raw.id), title: textField(raw.title).replace(/\s+/g, ' ').trim(), status: textField(raw.status) || 'unknown' })
      continue
    }
    const doc = normalizeReadyDocument(raw)
    if (!doc) { invalidDocuments += 1; continue }
    if (seenDocIds.has(doc.docId)) continue
    seenDocIds.add(doc.docId)
    const prev = previousByDocId.get(doc.docId) || null
    const isNew = !prev
    const changed = metadataChanged(prev, doc)
    const needsHash = !!doc.standardCode && (
      full
      || isNew
      || changed
      || !oldHashFor(prev)
      || prev?.hashState === 'stale'
      || prev?.hashState === 'failed'
    )
    const work = { doc, prev, isNew, changed, needsHash }
    workings.push(work)
    if (needsHash) candidates.push(work)
  }
  if (invalidDocuments > 0) warnings.push({ code: 'invalid-documents', message: `SpecFlow 文档列表中有 ${invalidDocuments} 条无法识别 id 的 ready 记录，已跳过` })

  // Hash candidates only; unchanged files are never fetched again.
  const deadlineMs = Number.isFinite(options.hashDeadlineMs) && options.hashDeadlineMs > 0
    ? options.hashDeadlineMs
    : DEFAULT_HASH_DEADLINE_MS
  const markdownTimeoutMs = Number.isFinite(options.markdownTimeoutMs) && options.markdownTimeoutMs > 0
    ? options.markdownTimeoutMs
    : DEFAULT_MARKDOWN_TIMEOUT_MS
  const deadlineSignal = AbortSignal.timeout(deadlineMs)
  const hashResults = new Map()
  let hashFailures = 0
  const hashFailedDocs = []

  await mapLimit(candidates, HASH_CONCURRENCY, async ({ doc }) => {
    try {
      const result = await fetchSpecflowMarkdown(status.baseUrl, doc.docId, {
        timeoutMs: markdownTimeoutMs,
        signal: deadlineSignal,
      })
      hashResults.set(doc.docId, { ok: true, hash: hashText(result.markdown), length: result.markdown.length })
    } catch (error) {
      const info = toSpecflowErrorInfo(error)
      const message = deadlineSignal.aborted ? '知识库扫描总时限已到，Markdown 内容指纹未完成' : info.message
      hashResults.set(doc.docId, { ok: false, message })
    }
  })

  const completedAtMs = Date.now()
  const scannedAt = new Date(completedAtMs).toISOString()
  const documents = []
  const addedDocs = []
  const contentChangedDocs = []
  const removedDocs = []
  const metadataChangedDocs = []

  for (const work of workings) {
    const { doc, prev, isNew, changed, needsHash } = work
    let contentHash = oldHashFor(prev)
    let hashState = contentHash ? (prev.hashState || 'hashed') : null
    let hashError = prev && prev.hashError ? prev.hashError : null
    let hashCheckedAt = prev && prev.hashCheckedAt ? prev.hashCheckedAt : null

    if (doc.standardCode) {
      if (needsHash) {
        const result = hashResults.get(doc.docId)
        if (result && result.ok) {
          contentHash = result.hash
          hashState = 'hashed'
          hashError = null
          hashCheckedAt = scannedAt
        } else {
          hashFailures += 1
          const message = result && result.message ? result.message : 'Markdown 读取失败'
          hashError = message
          hashState = contentHash ? 'stale' : 'failed'
          hashFailedDocs.push({ docId: doc.docId, title: doc.title, standardCode: doc.standardCode, message })
        }
      }
      if (!hashState && contentHash) hashState = 'hashed'
    } else {
      contentHash = null
      hashState = null
      hashError = null
      hashCheckedAt = null
    }

    const groupName = groupNames.get(doc.groupId) || (prev && prev.groupId === doc.groupId ? prev.groupName || '' : '')
    const finalDoc = {
      ...doc,
      groupName,
      contentHash,
      hashState,
      hashError,
      hashCheckedAt,
      firstSeenAt: prev && prev.firstSeenAt ? prev.firstSeenAt : scannedAt,
      lastSeenAt: scannedAt,
    }
    documents.push(finalDoc)

    if (!baseline) {
      if (isNew) {
        addedDocs.push({ docId: doc.docId, title: doc.title, standardCode: doc.standardCode })
      } else if (changed) {
        metadataChangedDocs.push({ docId: doc.docId, title: doc.title, standardCode: doc.standardCode })
      }
      if (prev && oldHashFor(prev) && contentHash && oldHashFor(prev) !== contentHash) {
        contentChangedDocs.push({
          docId: doc.docId,
          title: doc.title,
          standardCode: doc.standardCode,
          previousFingerprint: oldHashFor(prev),
          fingerprint: contentHash,
        })
      }
    }
  }

  const currentDocIds = new Set(documents.map(d => d.docId))
  const notReadyIds = new Set(notReady.map(d => d.docId))
  if (!baseline) {
    for (const prev of previousByDocId.values()) {
      if (currentDocIds.has(prev.docId)) continue
      removedDocs.push({
        docId: prev.docId,
        title: prev.title || '',
        standardCode: prev.standardCode || null,
        reason: notReadyIds.has(prev.docId) ? 'not-ready' : 'missing',
      })
    }
  }

  documents.sort((a, b) => a.docId.localeCompare(b.docId))
  const standardDocuments = documents.filter(d => !!d.standardCode)
  const uniqueCodes = new Set(standardDocuments.map(d => d.standardCode)).size
  const hashedDocuments = documents.filter(d => typeof d.contentHash === 'string' && d.contentHash).length
  const hashStateFailures = documents.filter(d => d.hashState === 'failed' || d.hashState === 'stale').length
  const added = baseline ? 0 : addedDocs.length
  const contentChanged = baseline ? 0 : contentChangedDocs.length
  const removed = baseline ? 0 : removedDocs.length
  const metadataChangedCount = baseline ? 0 : metadataChangedDocs.length
  const unchanged = baseline ? 0 : Math.max(0, documents.length - added - contentChanged)

  const counts = {
    readyDocuments: documents.length,
    nonReadySkipped: notReady.length,
    standardDocuments: standardDocuments.length,
    uniqueStandardCodes: uniqueCodes,
    nonStandardDocuments: documents.length - standardDocuments.length,
    duplicateStandardDocuments: standardDocuments.length - uniqueCodes,
    hashedDocuments,
    hashFailures: Math.max(hashFailures, hashStateFailures),
    added,
    contentChanged,
    removed,
    unchanged,
    metadataChanged: metadataChangedCount,
  }

  const fingerprint = ledgerFingerprint(documents)
  const previousFingerprint = previous
    ? (typeof previous.fingerprint === 'string' && previous.fingerprint ? previous.fingerprint : ledgerFingerprint(previous.documents))
    : null

  const scan = {
    mode: full ? 'full' : 'incremental',
    baseline,
    startedAt,
    scannedAt,
    durationMs: completedAtMs - startedAtMs,
    previousFingerprint,
    fingerprint,
    counts,
    addedDocs,
    contentChangedDocs,
    removedDocs,
    metadataChangedDocs,
    hashFailedDocs,
    warnings: [...warnings],
  }

  const ledger = {
    schemaVersion: LEDGER_SCHEMA_VERSION,
    createdAt: previous && previous.createdAt ? previous.createdAt : scannedAt,
    updatedAt: scannedAt,
    fingerprint,
    previousFingerprint,
    counts: {
      readyDocuments: counts.readyDocuments,
      nonReadySkipped: counts.nonReadySkipped,
      standardDocuments: counts.standardDocuments,
      uniqueStandardCodes: counts.uniqueStandardCodes,
      nonStandardDocuments: counts.nonStandardDocuments,
      duplicateStandardDocuments: counts.duplicateStandardDocuments,
      hashedDocuments: counts.hashedDocuments,
    },
    lastScan: scan,
    documents,
    notReady,
  }

  try {
    await writeLedger(ledger, ledgerFile)
  } catch (error) {
    const info = toSpecflowErrorInfo(error)
    const scanError = { phase: 'ledger-write', code: info.code || 'ledger-write-failed', message: info.message || String(error) }
    return {
      ok: false,
      status: markScanFailed(status, scanError),
      ledger: previous,
      scan: null,
      error: scanError,
    }
  }

  return { ok: true, status, ledger, scan, error: null }
}

/**
 * Public document view used by the browser (metadata only, no Markdown).
 * @param {any} doc
 */
export function publicKbDocument(doc) {
  return {
    docId: doc.docId,
    title: doc.title,
    standardCode: doc.standardCode || null,
    groupId: doc.groupId || '',
    groupName: doc.groupName || '',
    pages: finiteNumber(doc.pages),
    chars: finiteNumber(doc.chars),
    items: finiteNumber(doc.items),
    updatedAt: doc.updatedAt || '',
    contentHash: doc.contentHash || null,
    contentHashShort: doc.contentHash ? String(doc.contentHash).slice(0, 12) : null,
    hashState: doc.hashState || null,
    hashError: doc.hashError || null,
  }
}

/**
 * Compute exact normalized-code matches against one official snapshot.
 * Reminders group duplicate knowledge-base copies of the same old code.
 *
 * @param {any} snapshot official fetchSnapshot result (items with replaceCodes)
 * @param {any|null} ledger persisted ledger object
 * @param {any|null} status latest SpecFlow probe/scan status
 */
export function buildKbView(snapshot, ledger, status) {
  const docs = ledger && Array.isArray(ledger.documents) ? ledger.documents : []
  const docsByCode = new Map()
  for (const doc of docs) {
    if (!doc.standardCode) continue
    if (!docsByCode.has(doc.standardCode)) docsByCode.set(doc.standardCode, [])
    docsByCode.get(doc.standardCode).push(doc)
  }

  /** @type {Array<any>} */
  const reminders = []
  /** @type {Record<string, {oldDocs:any[], sameDocs:any[]}>} */
  const byOfficialPk = {}
  const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
  let sameCodeItems = 0
  let sameCodeDocs = 0
  let oldMatchedDocs = 0

  for (const item of items) {
    const oldMatches = []
    if (item.changeType === 'revised' && typeof item.replaceCodes === 'string') {
      for (const oldCode of extractStandardCodes(item.replaceCodes)) {
        const matches = docsByCode.get(oldCode)
        if (matches && matches.length > 0) oldMatches.push({ oldCode, docs: matches })
      }
    }

    let sameDocs = []
    let ownCode = ''
    if (typeof item.code === 'string') {
      const ownCodes = extractStandardCodes(item.code)
      ownCode = ownCodes[0] || ''
      if (ownCode && docsByCode.has(ownCode)) sameDocs = docsByCode.get(ownCode) || []
    }

    // A partial revision ("局部修订") normally keeps the same standard code,
    // so there is no "replaces" code to match. A knowledge-base copy of that
    // same code is still the old text the user needs to review.
    const hasReplaceCodes = typeof item.replaceCodes === 'string' && item.replaceCodes.trim() !== ''
    if (oldMatches.length === 0 && item.changeType === 'revised' && !hasReplaceCodes && sameDocs.length > 0) {
      oldMatches.push({ oldCode: ownCode, docs: sameDocs })
    }

    if (oldMatches.length === 0 && sameDocs.length === 0) continue

    const oldDocMap = new Map()
    for (const m of oldMatches) for (const d of m.docs) oldDocMap.set(d.docId, d)
    const oldDocs = [...oldDocMap.values()].map(publicKbDocument)
    const remainingSameDocs = sameDocs.filter(d => !oldDocMap.has(d.docId))
    const publicSame = remainingSameDocs.map(publicKbDocument)

    if (oldDocs.length === 0 && publicSame.length === 0) continue

    byOfficialPk[item.pk] = { oldDocs, sameDocs: publicSame }

    if (oldMatches.length > 0) {
      oldMatchedDocs += oldDocMap.size
      const firstDoc = oldMatches[0].docs[0]
      reminders.push({
        id: item.pk,
        officialPk: item.pk,
        officialCode: item.code,
        officialTitle: item.title,
        oldCode: oldMatches[0].oldCode,
        oldTitle: (firstDoc && firstDoc.title) || oldMatches[0].oldCode,
        oldMatches: oldMatches.map(m => ({
          oldCode: m.oldCode,
          title: (m.docs[0] && m.docs[0].title) || m.oldCode,
          docs: m.docs.map(publicKbDocument),
        })),
        docs: oldDocs,
        issuedAt: item.issuedAt ?? null,
        effectiveAt: item.effectiveAt ?? null,
        eventDay: item.eventDay || '',
        issuedDay: item.issuedAt ? dayFromMs(item.issuedAt) : '',
        effectiveDay: item.effectiveAt ? dayFromMs(item.effectiveAt) : '',
        detailUrl: item.detailUrl || null,
      })
    }
    if (publicSame.length > 0) {
      sameCodeItems += 1
      sameCodeDocs += publicSame.length
    }
  }

  const fallbackStatus = {
    state: 'not-scanned',
    connected: false,
    baseUrl: null,
    source: null,
    checkedAt: null,
    version: null,
    apiVersion: null,
    health: null,
    capabilities: null,
    warnings: [],
    error: null,
  }

  return {
    status: status || fallbackStatus,
    summary: summarizeLedger(ledger),
    scan: ledger && ledger.lastScan ? ledger.lastScan : null,
    reminders,
    byOfficialPk,
    matchSummary: {
      reminders: reminders.length,
      oldMatchedDocs,
      sameCodeItems,
      sameCodeDocs,
    },
  }
}

function dayFromMs(ms) {
  if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return ''
  return new Date(ms + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
}

/**
 * Fetch and preview the first few thousand characters of one known old
 * knowledge-base document.  The full Markdown is never returned to the page
 * and is not persisted by this function.
 *
 * @param {any|null} ledger
 * @param {string} docId
 * @param {string} baseUrl
 * @param {{ maxChars?: number, timeoutMs?: number }} [options]
 */
export async function previewKnowledgeBaseDocument(ledger, docId, baseUrl, options = {}) {
  const doc = ledger && Array.isArray(ledger.documents)
    ? ledger.documents.find(d => d.docId === docId)
    : null
  if (!doc) throw new SpecflowError('not-found', '该文档不在本地知识库台账中，无法预览 Markdown')
  if (!baseUrl) throw new SpecflowError('invalid-config', '缺少 SpecFlow 地址，无法读取 Markdown 预览')
  const maxChars = Number.isFinite(options.maxChars) && options.maxChars > 0 ? Math.floor(options.maxChars) : PREVIEW_MAX_CHARS
  const { title, markdown } = await fetchSpecflowMarkdown(baseUrl, docId, {
    timeoutMs: options.timeoutMs || DEFAULT_MARKDOWN_TIMEOUT_MS,
  })
  return {
    docId,
    title: title || doc.title,
    preview: markdown.slice(0, maxChars),
    totalChars: markdown.length,
    truncated: markdown.length > maxChars,
    fetchedAt: new Date().toISOString(),
    contentHash: doc.contentHash || null,
    contentHashShort: doc.contentHash ? String(doc.contentHash).slice(0, 12) : null,
    hashState: doc.hashState || null,
    ledgerScannedAt: ledger && ledger.lastScan && ledger.lastScan.scannedAt
      ? ledger.lastScan.scannedAt
      : (ledger && ledger.updatedAt) || null,
  }
}
