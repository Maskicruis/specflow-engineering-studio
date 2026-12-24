/**
 * Type declarations for the transport-neutral API in lib/platform-api.js.
 * Import with: import type * as StandardsApi from './types/standards-update-api.d.ts'
 */

export interface ApiError {
  code: string
  message: string
  details?: Record<string, unknown>
}

export type ApiResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: ApiError }

export type ChangeType = 'new' | 'revised' | 'abolished'
export type Discipline = 'electrical' | 'civil' | 'general'
export type StandardSource = 'hbba' | 'gb' | 'mohurd'

export interface StandardItem {
  pk: string
  code: string
  title: string
  changeType: ChangeType
  status?: string
  industry?: string
  department?: string
  recordNo?: string
  replaceCodes?: string
  disciplines?: Discipline[]
  issuedAt?: number | null
  effectiveAt?: number | null
  filedAt?: number | null
  repealedAt?: number | null
  eventDate?: number
  eventDay?: string
  detailUrl?: string
  onlineUrl?: string
  source?: StandardSource
  sourceName?: string
  verified?: Record<string, unknown> | null
  [key: string]: unknown
}

export interface KbReminder {
  id: string
  officialPk: string
  officialCode: string
  officialTitle: string
  oldCode: string
  oldTitle: string
  oldMatches: Array<{ oldCode: string; title: string; docs: unknown[] }>
  docs: unknown[]
  issuedAt?: number | null
  effectiveAt?: number | null
  eventDay?: string
  issuedDay?: string
  effectiveDay?: string
  detailUrl?: string | null
  [key: string]: unknown
}

export interface KbView {
  status: Record<string, unknown>
  summary: Record<string, unknown>
  scan: Record<string, unknown> | null
  reminders: KbReminder[]
  byOfficialPk: Record<string, { oldDocs: unknown[]; sameDocs: unknown[] }>
  matchSummary: Record<string, number>
  ledgerPath?: string
  [key: string]: unknown
}

export interface StandardsSnapshot {
  generatedAt: string
  today: string
  total: number
  items: StandardItem[]
  sources: Array<Record<string, unknown>>
  warnings: Array<Record<string, unknown>>
  coverageFrom?: string
  kb: KbView
  [key: string]: unknown
}

export type StandardDetail = Record<string, unknown>

export interface KbScanValue {
  ok: boolean
  status: Record<string, unknown>
  scan: Record<string, unknown> | null
  summary: Record<string, unknown>
  error: ApiError | Record<string, unknown> | null
  ledgerPath: string
}

export interface KbPreviewValue {
  docId: string
  title: string
  preview: string
  totalChars: number
  truncated: boolean
  fetchedAt: string
  contentHash: string | null
  contentHashShort: string | null
  hashState: string | null
  ledgerScannedAt: string | null
  [key: string]: unknown
}

export interface StandardsUpdateApi {
  readonly apiVersion: string
  readonly dataPaths: { dataDir: string; ledgerPath: string; gbNoticeCachePath: string }
  /** Generic serializable RPC used by any transport. */
  handle(endpoint: 'snapshot', payload?: { refresh?: boolean }): Promise<ApiResult<StandardsSnapshot>>
  handle(endpoint: 'detail', payload: { pk: string }): Promise<ApiResult<StandardDetail>>
  handle(endpoint: 'kb-scan', payload?: { full?: boolean }): Promise<ApiResult<KbScanValue>>
  handle(endpoint: 'kb-match', payload?: Record<string, never>): Promise<ApiResult<StandardsSnapshot>>
  handle(endpoint: 'kb-preview', payload: { docId: string }): Promise<ApiResult<KbPreviewValue>>
  handle(endpoint: string, payload?: unknown): Promise<ApiResult<unknown>>
  snapshot(request?: { refresh?: boolean }): Promise<ApiResult<StandardsSnapshot>>
  detail(pk: string): Promise<ApiResult<StandardDetail>>
  kbScan(request?: { full?: boolean }): Promise<ApiResult<KbScanValue>>
  kbMatch(): Promise<ApiResult<StandardsSnapshot>>
  kbPreview(docId: string): Promise<ApiResult<KbPreviewValue>>
}

export interface CreateStandardsApiOptions {
  /** Directory for kb-ledger.json and gb-notice-cache.json. */
  dataDir?: string
  ledgerFile?: string
  gbCacheFile?: string
  verifiedItems?: Record<string, unknown>
  /** Optional explicit local SpecFlow/新能源设计助手 origin. */
  specflowBaseUrl?: string
}

export declare function createStandardsApi(options?: CreateStandardsApiOptions): StandardsUpdateApi

/** Contract expected from the host by the React UI in src/client.jsx. */
export type StandardsUiRpc = (
  endpoint: string,
  payload?: unknown,
  signal?: AbortSignal,
) => Promise<ApiResult<unknown>>

export default createStandardsApi
