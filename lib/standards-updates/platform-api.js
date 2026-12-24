/**
 * Portable host API for the New energy standards update plugin.
 *
 * The file has no DSH, React, Electron or HTTP-server dependency.  A platform
 * only needs to:
 *   1. call createStandardsApi(options) once per plugin activation;
 *   2. expose api.handle(endpoint, payload) over its own RPC/IPC/HTTP bridge;
 *   3. pass the returned { ok, value | error } envelope to its UI unchanged.
 *
 * The five endpoints, including payloads and result shapes, are documented in
 * INTEGRATION.md.  The DSH adapter (index.js) is intentionally only a thin
 * registration layer around this API.
 */

import { readFileSync } from 'node:fs'
import path from 'node:path'

import { beijingDay, fetchDetail, fetchSnapshot } from './source.js'
import {
  buildKbView,
  getLedgerPath,
  previewKnowledgeBaseDocument,
  readLedger,
  scanKnowledgeBase,
  summarizeLedger,
} from './kb-ledger.js'
import {
  normalizeSpecflowBaseUrl,
  resolveSpecflowBaseUrl,
  toSpecflowErrorInfo,
} from './specflow.js'

export const PLATFORM_API_VERSION = '1.0'
export const API_ENDPOINTS = Object.freeze(['snapshot', 'detail', 'kb-scan', 'kb-match', 'kb-preview'])

const DETAIL_CACHE_LIMIT = 80

function loadVerifiedItems() {
  try {
    const parsed = JSON.parse(readFileSync(new URL('./data/verified.json', import.meta.url), 'utf8'))
    return parsed && typeof parsed === 'object' && parsed.items ? parsed.items : {}
  } catch {
    // Optional verification data only affects badges; listing still works.
    return {}
  }
}

/**
 * Create one isolated standards-update service instance.
 *
 * @param {{
 *   dataDir?: string,
 *   ledgerFile?: string,
 *   gbCacheFile?: string,
 *   verifiedItems?: Record<string, any>,
 *   specflowBaseUrl?: string,
 * }} [options]
 */
export function createStandardsApi(options = {}) {
  const defaultLedger = getLedgerPath()
  const dataDir = options.dataDir
    ? path.resolve(options.dataDir)
    : options.ledgerFile
      ? path.dirname(path.resolve(options.ledgerFile))
      : path.dirname(defaultLedger)
  const ledgerFile = options.ledgerFile ? path.resolve(options.ledgerFile) : path.join(dataDir, 'kb-ledger.json')
  const gbCacheFile = options.gbCacheFile ? path.resolve(options.gbCacheFile) : path.join(dataDir, 'gb-notice-cache.json')
  const verifiedItems = options.verifiedItems && typeof options.verifiedItems === 'object'
    ? options.verifiedItems
    : loadVerifiedItems()
  const specflowBaseUrl = typeof options.specflowBaseUrl === 'string' && options.specflowBaseUrl.trim()
    ? normalizeSpecflowBaseUrl(options.specflowBaseUrl)
    : null

  /** @type {{ day: string, snapshot: any } | null} */
  let snapshotCache = null
  /** @type {Promise<any> | null} */
  let snapshotInflight = null

  /** @type {Map<string, { day: string, detail: any }>} */
  const detailCache = new Map()

  /** Knowledge-base scan state, owned by this service instance. */
  let latestLedger = null
  let ledgerLoaded = false
  let latestKbStatus = null
  /** @type {Promise<any>} */
  let kbQueue = Promise.resolve()

  function enqueueKb(task) {
    const next = kbQueue.then(task, task)
    kbQueue = next.then(() => undefined, () => undefined)
    return next
  }

  async function ensureLedger() {
    if (!ledgerLoaded) {
      ledgerLoaded = true
      try {
        latestLedger = await readLedger(ledgerFile)
      } catch {
        latestLedger = null
      }
    }
    return latestLedger
  }

  async function snapshotValue(force) {
    const today = beijingDay(Date.now())
    if (!force && snapshotCache && snapshotCache.day === today) return snapshotCache.snapshot

    if (!snapshotInflight) {
      snapshotInflight = fetchSnapshot(verifiedItems, undefined, { gbCacheFile })
        .then((snapshot) => {
          snapshotCache = { day: snapshot.today, snapshot }
          return snapshot
        })
        .finally(() => {
          snapshotInflight = null
        })
    }

    try {
      return await snapshotInflight
    } catch (error) {
      if (snapshotCache) {
        const previous = snapshotCache.snapshot
        const message = error instanceof Error ? error.message : String(error)
        return {
          ...previous,
          stale: true,
          staleReason: message,
        }
      }
      throw error
    }
  }

  async function detailValue(pk) {
    const today = beijingDay(Date.now())
    const cached = detailCache.get(pk)
    if (cached && cached.day === today) return cached.detail

    const detail = await fetchDetail(pk)
    if (detailCache.size >= DETAIL_CACHE_LIMIT) {
      const oldest = detailCache.keys().next().value
      if (oldest !== undefined) detailCache.delete(oldest)
    }
    detailCache.set(pk, { day: today, detail })
    return detail
  }

  /**
   * GB announcements and MOHURD announcements do not share the hbba detail
   * page. Build a small compatible detail record from the current snapshot
   * item so any host detail pane keeps its normal layout.
   */
  function announcementDetail(pk) {
    const snapshot = snapshotCache && snapshotCache.snapshot
    const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
    const item = items.find(entry => entry && entry.pk === pk)
    if (!item) return null
    return {
      pk,
      standardNo: item.code || '',
      title: item.title || '',
      publishDate: '',
      implementDate: '',
      revisionType: item.changeType === 'revised' ? '修订' : item.changeType === 'abolished' ? '废止' : '新增',
      replacedStandards: item.replaceCodes || '',
      approver: item.department || '',
      industryClass: '',
      standardKind: item.source === 'mohurd' ? '工程建设国家标准' : '国家标准',
      ccs: '',
      ics: '',
      filingNo: '',
      filingDate: '',
      filingMonthly: '',
      scope: '',
      draftingUnits: '',
      drafters: '',
      fullTextAvailable: false,
      detailUrl: item.detailUrl || '',
      onlineUrl: '',
    }
  }

  async function kbScanValue(full) {
    try {
      const result = await enqueueKb(() => scanKnowledgeBase({
        full,
        ledgerFile,
        baseUrl: specflowBaseUrl || undefined,
      }))
      latestKbStatus = result.status
      ledgerLoaded = true
      if (result.ledger) latestLedger = result.ledger
      return {
        ok: result.ok,
        status: result.status,
        scan: result.scan,
        summary: summarizeLedger(latestLedger),
        error: result.error || null,
        ledgerPath: ledgerFile,
      }
    } catch (error) {
      const info = toSpecflowErrorInfo(error)
      const status = {
        state: info.code || 'error',
        connected: false,
        baseUrl: null,
        source: null,
        checkedAt: new Date().toISOString(),
        version: null,
        apiVersion: null,
        health: null,
        capabilities: null,
        warnings: [],
        error: { ...info, phase: 'scan' },
      }
      latestKbStatus = status
      ledgerLoaded = true
      try { latestLedger = await readLedger(ledgerFile) } catch { latestLedger = null }
      return {
        ok: false,
        status,
        scan: null,
        summary: summarizeLedger(latestLedger),
        error: { ...info, phase: 'scan' },
        ledgerPath: ledgerFile,
      }
    }
  }

  async function kbPreviewValue(docId) {
    const ledger = await ensureLedger()
    let baseUrl = specflowBaseUrl || (latestKbStatus && latestKbStatus.baseUrl)
    if (!baseUrl) {
      try {
        baseUrl = (await resolveSpecflowBaseUrl()).baseUrl
      } catch (error) {
        const info = toSpecflowErrorInfo(error)
        return { ok: false, error: { code: 'standard-updates/kb-preview-unavailable', message: info.message, details: { phase: 'preview' } } }
      }
    }
    try {
      const value = await previewKnowledgeBaseDocument(ledger, docId, baseUrl)
      return { ok: true, value }
    } catch (error) {
      const info = toSpecflowErrorInfo(error)
      return {
        ok: false,
        error: {
          code: 'standard-updates/kb-preview-unavailable',
          message: info.message,
          details: { ...info, phase: 'preview' },
        },
      }
    }
  }

  /**
   * Transport-neutral RPC handler. Every call returns the same serializable
   * envelope, so a host can bridge it over HTTP, Electron IPC, WebSocket, etc.
   *
   * @param {string} endpoint One of API_ENDPOINTS
   * @param {unknown} [payload]
   * @returns {Promise<{ ok: true, value: any } | { ok: false, error: { code: string, message: string, details: Record<string, unknown> } }>}
   */
  async function handle(endpoint, payload) {
    try {
      if (endpoint === 'snapshot') {
        const refresh = !!payload && typeof payload === 'object' && payload.refresh === true
        const snapshot = await snapshotValue(refresh)
        const ledger = await ensureLedger()
        const kb = buildKbView(snapshot, ledger, latestKbStatus)
        kb.ledgerPath = ledgerFile
        return { ok: true, value: { ...snapshot, kb } }
      }
      if (endpoint === 'detail') {
        const pk = payload && typeof payload === 'object' ? payload.pk : undefined
        if (typeof pk !== 'string' || pk.length === 0 || pk.length > 300) {
          return {
            ok: false,
            error: { code: 'standard-updates/invalid-request', message: 'invalid standard id', details: {} },
          }
        }
        if (/^[a-f0-9]{16,96}$/i.test(pk)) return { ok: true, value: await detailValue(pk) }
        if (pk.startsWith('gb:') || pk.startsWith('mohurd:')) {
          const value = announcementDetail(pk)
          if (value) return { ok: true, value }
          return {
            ok: false,
            error: {
              code: 'standard-updates/detail-unavailable',
              message: '该公告条目不在当前快照中，请重新汇总或打开官方公告链接。',
              details: {},
            },
          }
        }
        return {
          ok: false,
          error: { code: 'standard-updates/invalid-request', message: 'invalid standard id', details: {} },
        }
      }
      if (endpoint === 'kb-match') {
        // A knowledge-base-only rescan must never touch the public source:
        // recompute the view from the snapshot already cached in this instance.
        if (!snapshotCache || !snapshotCache.snapshot) {
          return {
            ok: false,
            error: { code: 'standard-updates/no-snapshot', message: '没有可用的官方快照，请先用“重新汇总”加载公开标准。', details: {} },
          }
        }
        const ledger = await ensureLedger()
        const kb = buildKbView(snapshotCache.snapshot, ledger, latestKbStatus)
        kb.ledgerPath = ledgerFile
        return { ok: true, value: { ...snapshotCache.snapshot, kb } }
      }
      if (endpoint === 'kb-scan') {
        const full = !!payload && typeof payload === 'object' && payload.full === true
        return { ok: true, value: await kbScanValue(full) }
      }
      if (endpoint === 'kb-preview') {
        const docId = payload && typeof payload === 'object' ? payload.docId : undefined
        if (typeof docId !== 'string' || docId.length === 0 || docId.length > 500) {
          return {
            ok: false,
            error: { code: 'standard-updates/invalid-request', message: 'invalid knowledge-base document id', details: {} },
          }
        }
        return await kbPreviewValue(docId)
      }
      return {
        ok: false,
        error: { code: 'standard-updates/not-found', message: `unknown endpoint: ${String(endpoint)}`, details: {} },
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error)
      return {
        ok: false,
        error: { code: 'standard-updates/source-unavailable', message, details: {} },
      }
    }
  }

  return Object.freeze({
    apiVersion: PLATFORM_API_VERSION,
    dataPaths: Object.freeze({ dataDir, ledgerPath: ledgerFile, gbNoticeCachePath: gbCacheFile }),
    handle,
    snapshot: (request = {}) => handle('snapshot', request),
    detail: (pk) => handle('detail', { pk }),
    kbScan: (request = {}) => handle('kb-scan', request),
    kbMatch: () => handle('kb-match', {}),
    kbPreview: (docId) => handle('kb-preview', { docId }),
  })
}

export default createStandardsApi
