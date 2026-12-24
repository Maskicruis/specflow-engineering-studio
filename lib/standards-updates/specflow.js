/**
 * Read-only adapter for the local SpecFlow (新能源设计助手) knowledge base.
 *
 * Only loopback HTTP servers are accepted.  The only requests this module
 * sends are GETs for health, capabilities, document metadata, groups and
 * document Markdown.  It never calls write, upload, delete or answer routes.
 *
 * Discovery precedence: SPECFLOW_KB_URL, then
 * ~/.dsh/integrations/specflow.json, then http://127.0.0.1:8790.
 * Capabilities are used as feature hints only: the installed 0.9.4 does not
 * list the documents-list or markdown GET routes even though both work, so
 * availability is decided by the actual read-only GET result.
 */

import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'

export const DEFAULT_SPECFLOW_BASE_URL = 'http://127.0.0.1:8790'
export const DEFAULT_SPECFLOW_TIMEOUT_MS = 8000

export class SpecflowError extends Error {
  /**
   * @param {string} code
   * @param {string} message
   * @param {Record<string, unknown>} [details]
   */
  constructor(code, message, details = {}) {
    super(message)
    this.name = 'SpecflowError'
    this.code = code
    this.details = details
  }
}

const LOOPBACK_V4 = /^127(?:\.\d{1,3}){3}$/

/** @param {string} hostname */
function isLoopbackHostname(hostname) {
  const host = String(hostname).toLowerCase()
  return host === 'localhost' || host === '::1' || host === '[::1]' || LOOPBACK_V4.test(host)
}

/**
 * Accept only a loopback HTTP origin, dropping any path, query or fragment.
 * @param {unknown} value
 * @returns {string} normalized origin
 */
export function normalizeSpecflowBaseUrl(value) {
  let parsed
  try {
    parsed = new URL(String(value ?? '').trim())
  } catch {
    throw new SpecflowError('invalid-config', 'SpecFlow baseUrl 不是有效的 URL')
  }
  if (parsed.protocol !== 'http:') {
    throw new SpecflowError('invalid-config', 'SpecFlow 适配器只允许回环 http 地址')
  }
  if (!isLoopbackHostname(parsed.hostname)) {
    throw new SpecflowError('invalid-config', 'SpecFlow 适配器只允许回环 http 地址（127.0.0.1 / localhost / ::1）')
  }
  if (parsed.username || parsed.password) {
    throw new SpecflowError('invalid-config', 'SpecFlow baseUrl 不得包含凭据')
  }
  return parsed.origin
}

/** The DSH home whose integrations/specflow.json is read. */
export function getDshHome() {
  return process.env.DSH_HOME && process.env.DSH_HOME.trim()
    ? path.resolve(process.env.DSH_HOME)
    : path.join(os.homedir(), '.dsh')
}

/** @returns {string} */
export function getSpecflowDiscoveryPath() {
  return path.join(getDshHome(), 'integrations', 'specflow.json')
}

/**
 * Resolve the SpecFlow origin from the environment, the DSH discovery record,
 * then the documented default.  An explicit but non-loopback origin is an
 * error rather than a silent fallback.
 * @returns {Promise<{ baseUrl: string, source: 'env'|'discovery'|'default', warnings: Array<{code:string,message:string}>, discovered?: Record<string, unknown> }>}
 */
export async function resolveSpecflowBaseUrl() {
  const warnings = []
  const envValue = process.env.SPECFLOW_KB_URL
  if (typeof envValue === 'string' && envValue.trim()) {
    return { baseUrl: normalizeSpecflowBaseUrl(envValue), source: 'env', warnings }
  }

  let record = null
  try {
    const text = await fs.readFile(getSpecflowDiscoveryPath(), 'utf8')
    try {
      record = JSON.parse(text)
    } catch {
      warnings.push({ code: 'discovery-unreadable', message: 'SpecFlow 服务发现文件不是有效 JSON，已回退到默认回环地址' })
    }
  } catch (error) {
    if (!error || error.code !== 'ENOENT') {
      warnings.push({ code: 'discovery-unreadable', message: '无法读取 SpecFlow 服务发现文件，已回退到默认回环地址' })
    }
  }

  if (record && typeof record === 'object' && typeof record.baseUrl === 'string' && record.baseUrl.trim()) {
    const baseUrl = normalizeSpecflowBaseUrl(record.baseUrl)
    return {
      baseUrl,
      source: 'discovery',
      warnings,
      discovered: {
        pid: Number.isFinite(record.pid) ? record.pid : null,
        appVersion: typeof record.appVersion === 'string' ? record.appVersion : null,
        startedAt: typeof record.startedAt === 'string' ? record.startedAt : null,
      },
    }
  }

  return { baseUrl: DEFAULT_SPECFLOW_BASE_URL, source: 'default', warnings }
}

/** Convert any thrown error into a serializable adapter failure. */
export function toSpecflowErrorInfo(error) {
  if (error instanceof SpecflowError) {
    return { code: error.code, message: error.message, ...error.details }
  }
  return {
    code: 'internal',
    message: error instanceof Error ? error.message : String(error),
  }
}

function networkErrorToSpecflowError(error, endpoint) {
  const causeCode = error && error.cause && typeof error.cause === 'object'
    ? error.cause.code
    : (error && typeof error === 'object' ? error.code : undefined)
  const name = error && typeof error === 'object' ? error.name : undefined
  if (name === 'TimeoutError' || name === 'AbortError' || causeCode === 'UND_ERR_CONNECT_TIMEOUT' || causeCode === 'UND_ERR_HEADERS_TIMEOUT' || causeCode === 'UND_ERR_BODY_TIMEOUT') {
    return new SpecflowError('timeout', `SpecFlow 请求超时：${endpoint}`, { endpoint, causeCode })
  }
  if (['ECONNREFUSED', 'ECONNRESET', 'ENOTFOUND', 'EHOSTUNREACH', 'ENETUNREACH', 'EAI_AGAIN', 'EPIPE', 'UND_ERR_SOCKET'].includes(causeCode)) {
    return new SpecflowError('disconnected', '无法连接本机新能源设计助手（SpecFlow）', { endpoint, causeCode })
  }
  return new SpecflowError('network-error', `SpecFlow 请求失败：${endpoint}`, { endpoint, causeCode })
}

/**
 * One read-only JSON GET against SpecFlow.
 * @param {string} baseUrl
 * @param {string} pathname
 * @param {{ timeoutMs?: number, signal?: AbortSignal }} [options]
 * @returns {Promise<any>} envelope.data
 */
export async function specflowGetJson(baseUrl, pathname, options = {}) {
  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0
    ? options.timeoutMs
    : DEFAULT_SPECFLOW_TIMEOUT_MS
  const timeoutSignal = AbortSignal.timeout(timeoutMs)
  const signal = options.signal ? AbortSignal.any([options.signal, timeoutSignal]) : timeoutSignal

  let response
  try {
    response = await fetch(`${baseUrl}${pathname}`, {
      method: 'GET',
      headers: { accept: 'application/json' },
      signal,
    })
  } catch (error) {
    throw networkErrorToSpecflowError(error, pathname)
  }

  let text
  try {
    text = await response.text()
  } catch (error) {
    throw networkErrorToSpecflowError(error, pathname)
  }

  if (response.status === 404) {
    throw new SpecflowError('not-found', `SpecFlow 接口返回 404：${pathname}`, { endpoint: pathname, status: 404 })
  }
  if (!response.ok) {
    throw new SpecflowError('http-error', `SpecFlow 返回 HTTP ${response.status}：${pathname}`, { endpoint: pathname, status: response.status })
  }

  let envelope
  try {
    envelope = JSON.parse(text)
  } catch {
    throw new SpecflowError('invalid-response', `SpecFlow 返回了非 JSON 响应：${pathname}`, { endpoint: pathname })
  }
  if (!envelope || typeof envelope !== 'object') {
    throw new SpecflowError('invalid-response', `SpecFlow 响应格式无效：${pathname}`, { endpoint: pathname })
  }
  if (envelope.ok === false) {
    throw new SpecflowError('api-error', envelope.error && envelope.error.message ? String(envelope.error.message) : 'SpecFlow API 返回错误', {
      endpoint: pathname,
      apiCode: envelope.error && envelope.error.code ? String(envelope.error.code) : undefined,
    })
  }
  return envelope.data
}

function shapeHealth(data) {
  const health = data && typeof data === 'object' ? data : {}
  const index = health.index && typeof health.index === 'object' ? health.index : {}
  const queue = health.queue && typeof health.queue === 'object' ? health.queue : {}
  return {
    service: typeof health.service === 'string' ? health.service : null,
    status: typeof health.status === 'string' ? health.status : null,
    version: typeof health.version === 'string' ? health.version : null,
    apiVersion: typeof health.apiVersion === 'string' ? health.apiVersion : null,
    index: {
      documents: Number.isFinite(index.documents) ? index.documents : null,
      entries: Number.isFinite(index.entries) ? index.entries : null,
    },
    queue: {
      pending: Array.isArray(queue.pending) ? queue.pending.length : Number(queue.pending) || 0,
      active: Array.isArray(queue.active) ? queue.active.length : Number(queue.active) || 0,
    },
    parserAvailable: typeof health.parserAvailable === 'boolean' ? health.parserAvailable : null,
  }
}

function shapeCapabilities(data) {
  const caps = data && typeof data === 'object' ? data : {}
  const endpoints = Array.isArray(caps.endpoints) ? caps.endpoints.filter(e => e && typeof e === 'object') : []
  const listDeclared = endpoints.some(e => /\bGET\b/i.test(String(e.method || '')) && /^\/api\/v1\/documents\s*(?:\?.*)?$/i.test(String(e.path || '').trim()))
  const markdownDeclared = endpoints.some(e => /\bGET\b/i.test(String(e.method || '')) && String(e.path || '').includes('/markdown'))
  return {
    product: typeof caps.product === 'string' ? caps.product : null,
    version: typeof caps.version === 'string' ? caps.version : null,
    apiVersion: typeof caps.apiVersion === 'string' ? caps.apiVersion : null,
    features: Array.isArray(caps.features) ? caps.features.filter(f => typeof f === 'string') : [],
    endpointCount: endpoints.length,
    documentListDeclared: listDeclared,
    markdownDeclared,
  }
}

/**
 * Probe health and capabilities in parallel.  Never throws for network or API
 * failures: callers receive a state and a structured error instead.
 * @param {{ timeoutMs?: number }} [options]
 */
export async function probeSpecflow(options = {}) {
  const checkedAt = new Date().toISOString()
  let config
  try {
    // A host may pass a configured local SpecFlow origin directly.  Without
    // that option the original environment/discovery/default resolution is
    // kept unchanged.
    config = typeof options.baseUrl === 'string' && options.baseUrl.trim()
      ? { baseUrl: normalizeSpecflowBaseUrl(options.baseUrl), source: 'option', warnings: [], discovered: null }
      : await resolveSpecflowBaseUrl()
  } catch (error) {
    const info = toSpecflowErrorInfo(error)
    return {
      state: info.code === 'invalid-config' ? 'invalid-config' : info.code,
      connected: false,
      baseUrl: null,
      source: null,
      checkedAt,
      version: null,
      apiVersion: null,
      health: null,
      capabilities: null,
      warnings: [],
      error: info,
    }
  }

  const timeoutMs = Number.isFinite(options.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_SPECFLOW_TIMEOUT_MS
  const [healthResult, capsResult] = await Promise.allSettled([
    specflowGetJson(config.baseUrl, '/api/v1/health', { timeoutMs }),
    specflowGetJson(config.baseUrl, '/api/v1/capabilities', { timeoutMs }),
  ])

  const warnings = [...config.warnings]
  const health = healthResult.status === 'fulfilled' ? shapeHealth(healthResult.value) : null
  const capabilities = capsResult.status === 'fulfilled' ? shapeCapabilities(capsResult.value) : null
  const healthError = healthResult.status === 'rejected' ? toSpecflowErrorInfo(healthResult.reason) : null
  const capsError = capsResult.status === 'rejected' ? toSpecflowErrorInfo(capsResult.reason) : null

  let state = 'online'
  let connected = false
  let error = null

  if (healthError) {
    state = healthError.code
    error = { ...healthError, phase: 'health' }
    if (capsError) warnings.push({ code: 'capabilities-unavailable', message: capsError.message })
  } else {
    connected = true
    if (capsError) {
      state = 'degraded'
      error = { ...capsError, phase: 'capabilities' }
      warnings.push({ code: 'capabilities-unavailable', message: `SpecFlow 能力探测失败（${capsError.code}），仍按实际 GET 结果继续：${capsError.message}` })
    }
  }

  return {
    state,
    connected,
    baseUrl: config.baseUrl,
    source: config.source,
    discovered: config.discovered ?? null,
    checkedAt,
    version: (health && health.version) || (capabilities && capabilities.version) || null,
    apiVersion: (health && health.apiVersion) || (capabilities && capabilities.apiVersion) || null,
    health,
    capabilities,
    warnings,
    error,
  }
}

/**
 * GET /api/v1/documents.
 * @param {string} baseUrl
 * @param {{ timeoutMs?: number, signal?: AbortSignal }} [options]
 */
export async function fetchSpecflowDocuments(baseUrl, options = {}) {
  const data = await specflowGetJson(baseUrl, '/api/v1/documents', options)
  const items = data && Array.isArray(data.items) ? data.items : null
  if (!items) throw new SpecflowError('invalid-response', 'SpecFlow documents 响应缺少 data.items 数组', { endpoint: '/api/v1/documents' })
  return items
}

/**
 * GET /api/v1/groups.
 * @param {string} baseUrl
 * @param {{ timeoutMs?: number, signal?: AbortSignal }} [options]
 */
export async function fetchSpecflowGroups(baseUrl, options = {}) {
  const data = await specflowGetJson(baseUrl, '/api/v1/groups', options)
  const items = data && Array.isArray(data.items) ? data.items : null
  if (!items) throw new SpecflowError('invalid-response', 'SpecFlow groups 响应缺少 data.items 数组', { endpoint: '/api/v1/groups' })
  return items
}

/**
 * GET /api/v1/documents/:id/markdown.  Callers must hash or preview the text
 * immediately; this adapter returns it only to the in-process caller.
 * @param {string} baseUrl
 * @param {string} docId
 * @param {{ timeoutMs?: number, signal?: AbortSignal }} [options]
 */
export async function fetchSpecflowMarkdown(baseUrl, docId, options = {}) {
  if (typeof docId !== 'string' || docId.length === 0 || docId.length > 500) {
    throw new SpecflowError('invalid-request', '无效的 SpecFlow 文档 ID')
  }
  const data = await specflowGetJson(baseUrl, `/api/v1/documents/${encodeURIComponent(docId)}/markdown`, options)
  if (!data || typeof data.markdown !== 'string') {
    throw new SpecflowError('invalid-response', 'SpecFlow markdown 响应缺少 data.markdown 字符串', { endpoint: '/api/v1/documents/:id/markdown' })
  }
  return {
    title: typeof data.title === 'string' ? data.title : '',
    markdown: data.markdown,
  }
}
