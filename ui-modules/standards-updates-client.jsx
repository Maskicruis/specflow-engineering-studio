/* New energy standards update — browser half.
 * A left-sidebar entry plus its own main-area page. It uses the host's theme
 * tokens, locale service, slot registrations and Connection RPC channel only.
 */
(function () {
  'use strict'

  const PACKAGE = '@dsh-local/view-7b7c3019-1041-480a-a016-da50399a4372'
  const NS = 'standardUpdates'
  const PANEL_ID = PACKAGE
  const RPC_CHANNEL = '/standard-updates-7b7c3019'
  const STACKED_MAX_WIDTH = 820

  // Assigned by the module factory below. The component declarations live in
  // this closure, so they share these bindings.
  let React
  let h

  const zh = {
    panelTitle: '新能源规范更新',
    pageTitle: '新能源规范更新平台',
    kicker: '新能源工程 · 规范动态',
    lead: '每日从公开标准信息源汇总风电、光伏、储能等新能源工程电气与土建专业规范的新增、修订、废止信息。',
    back: '返回对话',
    refresh: '重新汇总',
    refreshing: '汇总中…',
    loading: '正在从公开标准信息源汇总…',
    loadingHint: '首次打开会先扫描本机 SpecFlow 知识库，再并行查询行业标准、国家标准公告与住建部工程建设国标。知识库首次建账或全量重扫可能稍久；公开标准查询最长约 30 秒。',
    loadError: '暂时无法读取标准更新数据',
    loadErrorHint: '请检查网络后重试；未取得新数据前，不展示未经核实的内容。',
    retry: '重试',
    stale: '本次刷新失败，显示的是上一次成功汇总的快照（{time}）。',
    staleReason: '失败原因：{reason}',
    partial: '部分检索词获取失败，结果可能不完整：{terms}。',
    sourceLabel: '数据来源',
    sourceHbba: '行业标准',
    sourceGb: '国家标准',
    sourceMohurd: '工程建设国标',
    sourceSummary: '数据来源：{summary}',
    boundaryLabel: '数据边界',
    boundaryText: '自动查新：国家标准（GB/GB/T/GB/Z）＋行业标准（NB/T、DL/T 等）＋住建部工程建设国标（GB 50xxx）。',
    boundaryDetail: '自动查新来源：① 国家标准化管理委员会国家标准公告（GB/GB/T/GB/Z）；② 全国标准信息公共服务平台·行业标准信息服务平台（国家能源局、国家发展改革委发布的行业标准）；③ 住房城乡建设部标准公告（工程建设国家标准 GB 50xxx / GB/T 50xxx）。国标公告回扫自 2024-11-01。专业分类按标题关键词自动归类，仅供参考。',
    collectedAt: '汇总于 {time}',
    statsAria: '当前筛选范围的更新统计',
    statsNote: '统计为当前专业、时间与搜索条件下的各类型分布，不随“类型”筛选变化。',
    statTotal: '当前范围收录',
    statNew: '新增',
    statRevised: '修订',
    statAbolished: '废止',
    filtersAria: '筛选规范更新',
    filterSpecialty: '专业',
    filterRange: '时间',
    rangeBasis: '按备案/废止/公告日期',
    filterType: '类型',
    filterAll: '全部',
    specialtyElectrical: '电气',
    specialtyCivil: '土建',
    specialtyGeneral: '综合',
    range30: '近30天',
    range90: '近90天',
    range365: '近一年',
    rangeAll: '全部',
    typeNew: '新增',
    typeRevised: '修订',
    typeAbolished: '废止',
    searchPlaceholder: '搜索标准号或名称',
    searchAria: '搜索标准号或名称',
    resultCount: '当前筛选 {n} 项',
    visibleCount: '已显示 {shown} / {total} 项',
    loadMore: '加载更多（剩余 {n} 项）',
    emptyTitle: '当前筛选下暂无记录',
    emptyHint: '可切换专业或类型，或放宽时间范围。',
    clearSearch: '清除搜索',
    groupCount: '{n} 项',
    dateUnknown: '日期未注明',
    metaIssued: '发布',
    metaEffective: '实施',
    metaFiled: '备案',
    metaRepealed: '废止',
    soon: '即将实施',
    classificationNote: '专业按标题关键词自动归类，仅供筛选参考。',
    detailAria: '规范详情',
    detailEmptyTitle: '选择一条规范查看详情',
    detailEmptyHint: '左侧按日期汇总每日更新；点击任意一条即可查看主要变化、条款对比与设计提示。',
    officialDetail: '官方著录详情',
    officialFullText: '官方公开文本',
    officialPdf: '新版公开PDF',
    blockSummary: '主要变化摘要',
    verifiedBadge: '已核验 · 新版前言',
    pendingBadge: '待核实',
    summaryPending: '待核实：尚未从官方公开文本中核验该规范的主要变化。可先查看官方著录信息与来源链接；正式使用前请核对标准正文。',
    summaryNew: '新增规范，无旧版可对比。本平台仅核验官方著录信息，规范内容请以正式出版文本为准。',
    summaryAbolished: '已废止规范，无新版可对比。废止依据及替代关系待核实，请以官方公告为准。',
    blockCompare: '新版前言变化要点（旧版原文待核实）',
    compareExplain: '以下单栏摘录自新版标准官方公开PDF“前言”的变化要点，并非新旧条文逐条对照。旧版全文未在官方平台公开，不能核对的旧版原文统一标注“待核实”；本平台不编造旧版条文。',
    compareOldPending: '旧版原文待核实',
    notApplicableBadge: '不适用',
    comparePending: '待核实：未获取可核验的新旧版本全文，无法生成条款对比。',
    compareNotApplicableNew: '新增规范没有旧版可供对比。',
    compareNotApplicableAbolished: '已废止规范没有新版可供对比。',
    compareShowAll: '展开全部 {n} 条',
    compareShowLess: '收起',
    kindAdded: '增加',
    kindRemoved: '删除',
    kindChanged: '调整',
    blockNotes: '设计人员注意事项',
    notesExplain: '据新版前言变化条目归纳，供设计交底和校审自查；技术细节以标准正文为准。',
    notesPending: '待核实：尚无可靠全文可供提炼，暂不给出注意事项。',
    notesPendingNew: '尚未核验全文；采用新增规范前请以正式出版文本为准。',
    notesPendingAbolished: '已废止规范无新版；请核实废止依据与替代标准后再更新设计依据。',
    blockScope: '适用范围',
    blockOfficial: '官方著录',
    blockEvidence: '来源与核验说明',
    published: '发布日期',
    effective: '实施日期',
    filed: '备案日期',
    repealed: '废止日期',
    filingNo: '备案号',
    replaces: '代替标准',
    dept: '批准发布部门',
    industryClass: '行业分类',
    standardKind: '标准类别',
    ccs: '中国标准分类号',
    ics: '国际标准分类号',
    status: '标准状态',
    draftingUnits: '起草单位',
    statusCurrent: '现行',
    statusSoon: '即将实施',
    statusAbolished: '废止',
    evidenceVerified: '变化条目来源：新版标准官方公开PDF的“前言”（核验日期 {date}）。旧版全文：官方平台未公开。',
    evidencePending: '当前来源仅提供官方著录信息；尚未取得可核验全文。',
    caveatLabel: '注意',
    detailLoading: '正在读取官方著录详情…',
    detailError: '官方著录详情暂时无法读取；下方仅显示列表著录信息，适用范围与起草信息待核实。',
    detailRetry: '重新读取',
    footnote: '本平台为公开标准信息的汇总展示，不替代正式标准文本；标准状态、日期与条款以官方发布为准。时间筛选：行业标准新增/修订按备案日期、废止按废止日期；国家标准与工程建设国标按公告日期。类别按来源状态、“代替标准”著录及公告中的局部修订归纳。页面首次打开时按日汇总，点击“重新汇总”可立即重新查询。',
    verifiedChanges: '共 {n} 条变化要点',
    noChanges: '新版前言未列出具体变化条目。',
    detailSectionScopeEmpty: '待核实：官方著录详情暂不可用。',
    stageKbScan: '正在扫描知识库（SpecFlow）…',
    stageKbFullScan: '正在全量重扫知识库（SpecFlow）…',
    stageOfficialQuery: '正在查询公开标准…',
    stageKbMatching: '正在更新知识库匹配…',
    refreshFailed: '公开标准刷新失败：{message}（仍显示上次快照）。',
    kbKicker: 'SpecFlow · 本机知识库',
    kbTitle: '知识库更新提醒',
    kbDescription: '只读匹配本机新能源设计助手（SpecFlow）知识库：当官方修订条目所代替的旧版标准号已在知识库时提醒。',
    kbConnected: 'SpecFlow {version} 已连接',
    kbConnectedNoVersion: 'SpecFlow 已连接',
    kbRescan: '增量重新扫描',
    kbFullRescan: '全量重扫',
    kbRescanShort: '重新扫描',
    kbRescanning: '扫描中…',
    kbRescanHelp: '「重新扫描」默认增量：只重查新增、元数据变化或上次失败的候选，不读取未变 Markdown（省时、省 token；不调用模型）。「全量重扫」会重读全部规范 Markdown 并重算 hash，可发现元数据没变但正文已变化；代价是更多本地读取和耗时（仍不调用模型）。',
    kbStateOnline: '已连接',
    kbStateDegraded: '已连接（能力探测部分失败）',
    kbCompactOnline: '已连接 · {codes} 个标准号',
    kbCompactDegraded: '已连接（能力探测部分失败）· {codes} 个标准号',
    kbDetailsSummary: '扫描详情与说明',
    kbDetailsCounts: 'ready {ready} · 规范文档 {standard} · 标准号 {codes} · 未识别 {other} · 异常/未就绪 {nonReady} · 重复副本 {duplicates}',
    kbDetailsDiff: '上次扫描：新增 {added} · 内容变化 {contentChanged} · 移除 {removed} · 元数据变化 {metadataChanged}',
    kbDetailsBaselineTag: '首次建账',
    kbConnectedDegraded: 'SpecFlow {version} 已连接（能力探测部分失败）',
    kbStateDisconnected: '未运行 / 无法连接',
    kbStateTimeout: '请求超时',
    kbStateNotFound: '接口不存在（404）',
    kbStateHttpError: '返回 HTTP 错误',
    kbStateInvalidResponse: '响应格式无效',
    kbStateApiError: '接口返回错误',
    kbStateInvalidConfig: '配置无效',
    kbStateNetworkError: '网络错误',
    kbStateNotScanned: '尚未扫描',
    kbStateUnknown: '未知状态',
    kbStateScanFailed: '知识库扫描失败',
    kbOfflineTitle: '知识库扫描未完成',
    kbOfflineHint: '无法从本机新能源设计助手（SpecFlow）取得最新知识库台账，因此不显示“无命中”或零提醒。请确认 SpecFlow 正在运行后重试。',
    kbScanFailedTitle: '知识库扫描未完成（台账错误）',
    kbScanFailedHint: 'SpecFlow 可能仍在线，但本地知识库台账读取或写入失败，本轮扫描未完成；不会显示正常零提醒或当前匹配结果。请查看错误并重试。',
    kbErrPhaseLedgerRead: '台账读取失败',
    kbErrPhaseLedgerWrite: '台账写入失败',
    kbNoLedgerTitle: '知识库在线，但本地台账不可用',
    kbNoLedgerHint: '本轮无法读取或保存知识库台账，无法确认匹配结果；不会显示正常的零提醒。请查看错误并重新扫描。',
    kbOfflineLast: '上次成功扫描：{time} · {ready} 篇（规范文档 {standard} 篇）',
    kbOfflineNoLedger: '尚无本地知识库台账（首次扫描未完成）。',
    kbOfflineEndpoint: '地址：{baseUrl}',
    kbOfflineError: '详情：{message}',
    kbStats: '知识库已扫描 {ready} 篇 · 规范文档 {standard} 篇（{codes} 个标准号）· 上轮变更 {changes}',
    kbStatsBaseline: '知识库已扫描 {ready} 篇 · 规范文档 {standard} 篇（{codes} 个标准号）· 首次建账',
    kbStatsDetail: '重复副本 {duplicates} 篇 · 未识别标准号资料 {other} 篇 · 已跳过未 ready 文档 {nonReady} 篇',
    kbFingerprintLine: '台账指纹 {fp} · 扫描于 {time}',
    kbFingerprintChangedLine: '台账指纹 {prev} → {fp} · 扫描于 {time}',
    kbNoRemindersTitle: '暂无“知识库旧版被新版代替”的匹配',
    kbNoRemindersHint: '当前官方快照的修订条目中，被代替标准号未命中知识库台账。匹配仅使用归一化标准号精确比对。',
    kbNoRemindersShort: '已扫描知识库，暂无需关注的规范更新。',
    kbScannedAtShort: '{time} 扫描',
    kbPartialEmpty: '本轮没有匹配到旧版提醒，但有 {n} 篇规范文档的 Markdown 指纹未获取或已过期，知识库扫描不完整，结果待核实。',
    kbSameCountSummary: '另有 {n} 条官方规范的同一版本已存在于知识库（非更新提醒）。',
    kbReminderLead: '据官方“代替标准”著录，新版 {newCode} 代替/更新了旧版标准号 {codes}；知识库中存有该旧版的本地副本《{oldTitle}》，建议核对设计依据是否需要更新。',
    kbReminderShortLead: '《{oldTitle}》有更新',
    kbReminderShortNew: '新版：{code} {title}',
    kbReminderShortEffective: '实施：{date}',
    kbReminderOldCodes: '旧标准号：{codes}',
    kbReminderCopies: '知识库旧版副本 {n} 篇',
    kbViewCompare: '查看对比',
    kbOpenOfficial: '官方来源',
    kbHashFailures: '有 {n} 篇规范文档的 Markdown 指纹获取失败或已过期，相关提醒可能不完整（待核实）。',
    kbScanRpcError: '知识库扫描请求失败：{message}',
    kbPreviewOpen: '展开预览',
    kbPreviewLoading: '正在读取 Markdown 预览…',
    kbPreviewClose: '收起预览',
    kbPreviewError: 'Markdown 预览读取失败：{message}',
    kbPreviewMeta: '仅预览前 {shown} 字 / 全文 {total} 字（不传输全文）',
    kbPreviewVersion: '预览读取于 {time} · 内容指纹 {hash} · 台账扫描于 {scanTime}',
    kbOpenMarkdown: '打开知识库旧版 Markdown',
    kbDocId: 'docId',
    kbGroupLabel: '分组',
    kbPagesLabel: '页数',
    kbLastUpdated: '最后更新',
    kbHashLabel: '内容 hash',
    kbHashStaleLabel: '上次指纹，待重核',
    kbHashMissing: '—',
    kbOldSectionTitle: '知识库旧版',
    kbNoOldDoc: '知识库台账中未匹配到该规范的旧版（按归一化标准号精确匹配）。',
    kbNoOldDocOffline: '知识库当前不可用或扫描未完成，无法确认是否存在旧版。',
    kbStaleLedgerNote: '知识库当前不可用或扫描未完成；以下匹配来自上次成功扫描的台账（{time}）。',
    kbSameEditionTitle: '知识库同版本文档',
    kbUngrouped: '未分组',
    kbBadgeOld: '知识库已有旧版',
    kbFocusAdjusted: '已自动清除会遮挡该条目的筛选条件（专业/时间/类型/搜索），以显示对应官方条目及对比。',
    kbLedgerPath: '本地台账：{path}',
    kbAuthorityNote: '说明：知识库是本机副本，hash 只证明该副本的内容；匹配只说明标准号被代替，不等于正式标准结论，请以正式标准文本为准。',
  }

  const en = {
    panelTitle: 'Standards update',
    pageTitle: 'New energy standards update',
    kicker: 'New energy engineering · standards watch',
    lead: 'A daily digest of new, revised and withdrawn public standards for wind, solar and energy-storage engineering, with electrical and civil filters.',
    back: 'Back to conversation',
    refresh: 'Refresh now',
    refreshing: 'Refreshing…',
    loading: 'Collecting from the public standards source…',
    loadingHint: 'The first visit scans the local SpecFlow knowledge base, then queries industry standards, national-standard announcements and MOHURD engineering-construction standards in parallel. The initial knowledge-base ledger or a full rescan may take longer; official queries stop after about 30 seconds.',
    loadError: 'The standards digest is temporarily unavailable',
    loadErrorHint: 'Check the network and retry. No unverified updates are shown when fresh data is unavailable.',
    retry: 'Retry',
    stale: 'The last refresh failed. Showing the previous successful snapshot ({time}).',
    staleReason: 'Reason: {reason}',
    partial: 'Some search terms failed, so the result may be incomplete: {terms}.',
    sourceLabel: 'Source',
    sourceHbba: 'Industry standards',
    sourceGb: 'National standards',
    sourceMohurd: 'Engineering-construction national standards',
    sourceSummary: 'Sources: {summary}',
    boundaryLabel: 'Data boundary',
    boundaryText: 'Auto-query: national standards (GB/GB/T/GB/Z) + industry standards (NB/T, DL/T, etc.) + MOHURD engineering-construction national standards (GB 50xxx).',
    boundaryDetail: 'Auto-query sources: (1) SAMR national-standard announcements (GB/GB/T/GB/Z); (2) the Industry Standards Information Service Platform of the National Public Standards Service Platform (industry standards issued by the National Energy Administration or the National Development and Reform Commission); (3) MOHURD standard announcements (engineering-construction national standards GB 50xxx / GB/T 50xxx). National-standard announcements are backfilled from 2024-11-01. Discipline is inferred from title keywords for filtering only.',
    collectedAt: 'Collected {time}',
    statsAria: 'Update counts for the current filters',
    statsNote: 'Counts show the type distribution for the current discipline, period and search; they do not change with the Type filter.',
    statTotal: 'Records in range',
    statNew: 'New',
    statRevised: 'Revised',
    statAbolished: 'Withdrawn',
    filtersAria: 'Filter standards updates',
    filterSpecialty: 'Discipline',
    filterRange: 'Period',
    rangeBasis: 'by filing / withdrawal / announcement date',
    filterType: 'Type',
    filterAll: 'All',
    specialtyElectrical: 'Electrical',
    specialtyCivil: 'Civil',
    specialtyGeneral: 'General',
    range30: '30 days',
    range90: '90 days',
    range365: '1 year',
    rangeAll: 'All time',
    typeNew: 'New',
    typeRevised: 'Revised',
    typeAbolished: 'Withdrawn',
    searchPlaceholder: 'Search code or title',
    searchAria: 'Search by standard code or title',
    resultCount: '{n} matching records',
    visibleCount: 'Showing {shown} / {total}',
    loadMore: 'Show more ({n} left)',
    emptyTitle: 'No records match these filters',
    emptyHint: 'Try another discipline or type, or widen the period.',
    clearSearch: 'Clear search',
    groupCount: '{n} records',
    dateUnknown: 'Date not recorded',
    metaIssued: 'Published',
    metaEffective: 'Effective',
    metaFiled: 'Filed',
    metaRepealed: 'Withdrawn',
    soon: 'not yet effective',
    classificationNote: 'Discipline is inferred from title keywords for filtering only.',
    detailAria: 'Standard details',
    detailEmptyTitle: 'Select a standard to view details',
    detailEmptyHint: 'Daily updates are grouped by date on the left. Select one to view the change summary, clause comparison and design notes.',
    officialDetail: 'Official record',
    officialFullText: 'Official public text',
    officialPdf: 'New-edition PDF',
    blockSummary: 'Summary of main changes',
    verifiedBadge: 'Verified · new preface',
    pendingBadge: 'Pending verification',
    summaryPending: 'Pending verification: the main changes have not been verified against official public text. Review the official record and source link, and confirm against the published standard before use.',
    summaryNew: 'New standard, with no previous edition to compare. Only the official record has been verified; the content remains subject to the published text.',
    summaryAbolished: 'Withdrawn standard, with no new edition to compare. The withdrawal basis and replacement relationship remain pending verification against the official announcement.',
    blockCompare: 'Change points in the new preface (old-edition text pending verification)',
    compareExplain: 'This single-column excerpt quotes change points from the “Foreword” of the official new-edition PDF. It is not a clause-by-clause old/new comparison. The old full text is not published on the official platform, so every old-text item is marked pending verification; no old clauses are invented.',
    compareOldPending: 'Old-edition text pending verification',
    notApplicableBadge: 'Not applicable',
    comparePending: 'Pending verification: no reliable new-and-old full texts were available, so no clause comparison can be produced.',
    compareNotApplicableNew: 'A new standard has no previous edition to compare.',
    compareNotApplicableAbolished: 'A withdrawn standard has no new edition to compare.',
    compareShowAll: 'Show all {n} entries',
    compareShowLess: 'Collapse',
    kindAdded: 'Added',
    kindRemoved: 'Removed',
    kindChanged: 'Changed',
    blockNotes: 'Notes for designers',
    notesExplain: 'Synthesised from the new preface change entries for design briefings and review checks; the standard text governs technical details.',
    notesPending: 'Pending verification: no reliable full text is available to derive notes.',
    notesPendingNew: 'The full text is not yet verified; confirm the published text before adopting a new standard.',
    notesPendingAbolished: 'A withdrawn standard has no new edition; confirm the withdrawal basis and successor before updating design bases.',
    blockScope: 'Scope of application',
    blockOfficial: 'Official record',
    blockEvidence: 'Sources and verification',
    published: 'Published',
    effective: 'Effective',
    filed: 'Filed',
    repealed: 'Withdrawn',
    filingNo: 'Filing number',
    replaces: 'Replaces',
    dept: 'Approving authority',
    industryClass: 'Industry class',
    standardKind: 'Standard type',
    ccs: 'Chinese classification (CCS)',
    ics: 'International classification (ICS)',
    status: 'Status',
    draftingUnits: 'Drafting organisations',
    statusCurrent: 'Current',
    statusSoon: 'Not yet effective',
    statusAbolished: 'Withdrawn',
    evidenceVerified: 'Change entries come from the official public PDF of the new standard, “Foreword” (verified {date}). The old-edition full text is not published on the official platform.',
    evidencePending: 'This source currently provides official bibliographic records only; no reliable full text has been obtained.',
    caveatLabel: 'Caution',
    detailLoading: 'Loading the official record details…',
    detailError: 'The official record details are temporarily unavailable. Bibliographic data below comes from the list record; scope and drafting information remain pending verification.',
    detailRetry: 'Reload details',
    footnote: 'This page summarises public standards information. It does not replace the official standard text; status, dates and clauses follow the official release. Period filters use filing dates for new/revised industry standards and withdrawal dates for withdrawn ones; national standards and engineering-construction national standards use their announcement date. Update types follow the source status, “replaces” field and any partial-revision notice. The digest refreshes on the first visit of each day, or immediately with “Refresh now”.',
    verifiedChanges: '{n} change entries',
    noChanges: 'The new preface lists no specific change entries.',
    detailSectionScopeEmpty: 'Pending verification: the official record detail is unavailable.',
    stageKbScan: 'Scanning the knowledge base (SpecFlow)…',
    stageKbFullScan: 'Full knowledge-base rescan (SpecFlow)…',
    stageOfficialQuery: 'Querying the public standards source…',
    stageKbMatching: 'Updating knowledge-base matches…',
    refreshFailed: 'The public standards refresh failed: {message} (the previous snapshot is still shown).',
    kbKicker: 'SpecFlow · local knowledge base',
    kbTitle: 'Knowledge-base update alerts',
    kbDescription: 'Read-only matching against the local 新能源设计助手 (SpecFlow) knowledge base: alerts appear when an old standard replaced by a revised official record is already in the knowledge base.',
    kbConnected: 'SpecFlow {version} connected',
    kbConnectedNoVersion: 'SpecFlow connected',
    kbRescan: 'Incremental rescan',
    kbFullRescan: 'Full rescan',
    kbRescanShort: 'Rescan',
    kbRescanning: 'Scanning…',
    kbRescanHelp: '“Rescan” is incremental by default: it only re-checks new, metadata-changed or previously failed candidates and does not read unchanged Markdown (faster, saves tokens; no model is called). “Full rescan” re-reads all standard Markdown and recomputes hashes, so it can detect a content change even when metadata is unchanged; the cost is reading every standard document and taking longer (no model is called either).',
    kbStateOnline: 'Connected',
    kbStateDegraded: 'Connected (capability probe partly failed)',
    kbCompactOnline: 'Connected · {codes} standard codes',
    kbCompactDegraded: 'Connected (capability probe partly failed) · {codes} standard codes',
    kbDetailsSummary: 'Scan details and notes',
    kbDetailsCounts: 'ready {ready} · standards {standard} · codes {codes} · unrecognized {other} · error/not-ready {nonReady} · duplicate copies {duplicates}',
    kbDetailsDiff: 'Last scan: added {added} · content changed {contentChanged} · removed {removed} · metadata changed {metadataChanged}',
    kbDetailsBaselineTag: 'initial baseline',
    kbConnectedDegraded: 'SpecFlow {version} connected (capability probe partly failed)',
    kbStateDisconnected: 'Not running / cannot connect',
    kbStateTimeout: 'Request timed out',
    kbStateNotFound: 'Endpoint not found (404)',
    kbStateHttpError: 'HTTP error',
    kbStateInvalidResponse: 'Invalid response',
    kbStateApiError: 'API error',
    kbStateInvalidConfig: 'Invalid configuration',
    kbStateNetworkError: 'Network error',
    kbStateNotScanned: 'Not scanned yet',
    kbStateUnknown: 'Unknown state',
    kbStateScanFailed: 'Knowledge-base scan failed',
    kbOfflineTitle: 'Knowledge-base scan did not complete',
    kbOfflineHint: 'The latest knowledge-base ledger could not be obtained from the local 新能源设计助手 (SpecFlow), so neither a “no hits” nor a zero-alert state is shown. Confirm that SpecFlow is running and retry.',
    kbScanFailedTitle: 'Knowledge-base scan did not complete (ledger error)',
    kbScanFailedHint: 'SpecFlow may still be online, but reading or writing the local knowledge-base ledger failed, so this scan did not complete; the normal zero-alert or current-match state is not shown. Check the error and retry.',
    kbErrPhaseLedgerRead: 'Ledger read failed',
    kbErrPhaseLedgerWrite: 'Ledger write failed',
    kbNoLedgerTitle: 'Knowledge base online, but local ledger unavailable',
    kbNoLedgerHint: 'The knowledge-base ledger could not be read or saved this round, so matching cannot be confirmed; the normal zero-alert state is not shown. Check the error and rescan.',
    kbOfflineLast: 'Previous successful scan: {time} · {ready} documents (standards {standard})',
    kbOfflineNoLedger: 'No local knowledge-base ledger yet (the first scan did not complete).',
    kbOfflineEndpoint: 'Address: {baseUrl}',
    kbOfflineError: 'Detail: {message}',
    kbStats: 'Knowledge base scanned: {ready} docs · standards {standard} ({codes} codes) · last change {changes}',
    kbStatsBaseline: 'Knowledge base scanned: {ready} docs · standards {standard} ({codes} codes) · initial baseline',
    kbStatsDetail: 'Duplicate copies {duplicates} · records without a standard code {other} · not-ready documents skipped {nonReady}',
    kbFingerprintLine: 'Ledger fingerprint {fp} · scanned {time}',
    kbFingerprintChangedLine: 'Ledger fingerprint {prev} → {fp} · scanned {time}',
    kbNoRemindersTitle: 'No “old knowledge-base edition replaced by a new edition” match',
    kbNoRemindersHint: 'None of the replaced standard numbers in the current official revised records matched the knowledge-base ledger. Matching is an exact comparison of normalized standard numbers only.',
    kbNoRemindersShort: 'Knowledge base scanned; no standard updates need attention.',
    kbScannedAtShort: 'scanned {time}',
    kbPartialEmpty: 'No old-edition alert matched this round, but the Markdown hash is missing or stale for {n} standard documents, so the knowledge-base scan is incomplete and the result is pending verification.',
    kbSameCountSummary: '{n} official records have the same edition already in the knowledge base (not update alerts).',
    kbReminderLead: 'According to the official “Replaces” record, the new {newCode} replaces/updates old standard number(s) {codes}. The knowledge base holds a local copy of the old edition 《{oldTitle}》; check whether design bases need updating.',
    kbReminderShortLead: '《{oldTitle}》 has an update',
    kbReminderShortNew: 'New: {code} {title}',
    kbReminderShortEffective: 'Effective: {date}',
    kbReminderOldCodes: 'Old standard number(s): {codes}',
    kbReminderCopies: '{n} old-edition copies in the knowledge base',
    kbViewCompare: 'View comparison',
    kbOpenOfficial: 'Official source',
    kbHashFailures: 'Markdown hashes failed or are stale for {n} standard documents; related alerts may be incomplete (pending verification).',
    kbScanRpcError: 'Knowledge-base scan request failed: {message}',
    kbPreviewOpen: 'Show preview',
    kbPreviewLoading: 'Loading Markdown preview…',
    kbPreviewClose: 'Collapse preview',
    kbPreviewError: 'Markdown preview failed: {message}',
    kbPreviewMeta: 'Preview of the first {shown} characters / {total} characters total (full text is not transferred).',
    kbPreviewVersion: 'Preview fetched {time} · content hash {hash} · ledger scanned {scanTime}',
    kbOpenMarkdown: 'Open old knowledge-base Markdown',
    kbDocId: 'docId',
    kbGroupLabel: 'Group',
    kbPagesLabel: 'Pages',
    kbLastUpdated: 'Last updated',
    kbHashLabel: 'Content hash',
    kbHashStaleLabel: 'previous fingerprint, pending re-check',
    kbHashMissing: '—',
    kbOldSectionTitle: 'Knowledge-base old edition',
    kbNoOldDoc: 'No old edition of this standard was matched in the knowledge-base ledger (exact normalized-code match).',
    kbNoOldDocOffline: 'The knowledge base is unavailable or its scan did not complete, so it is not possible to confirm whether an old edition exists.',
    kbStaleLedgerNote: 'The knowledge base is unavailable or its scan did not complete; the matches below come from the previous successful ledger scan ({time}).',
    kbSameEditionTitle: 'Same-edition standard documents in the knowledge base',
    kbUngrouped: 'Ungrouped',
    kbBadgeOld: 'Old edition in knowledge base',
    kbFocusAdjusted: 'Filters (discipline, period, type or search) were cleared automatically so the matching official record and its comparison can be shown.',
    kbLedgerPath: 'Local ledger: {path}',
    kbAuthorityNote: 'Note: the knowledge base is a local copy, and its hash only identifies that copy’s content. A match only says the standard number was replaced; it is not a formal standards conclusion. Rely on the official standard text.',
  }

  const CSS = `
.su-page { box-sizing: border-box; height: 100%; min-height: 0; overflow-y: auto; overflow-x: hidden; color: var(--dsw-alias-label-primary); background: var(--dsw-alias-bg-base); }
.su-page *, .su-page *::before, .su-page *::after { box-sizing: border-box; }
.su-page button, .su-page input { font-family: inherit; }
.su-wrap { max-width: 1240px; margin: 0 auto; padding: 28px clamp(16px, 4vw, 48px) 48px; display: flex; flex-direction: column; gap: 16px; }
.su-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 14px 20px; }
.su-head-main { min-width: 0; flex: 1 1 420px; }
.su-kicker { font-size: 11px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; color: var(--dsw-alias-brand-primary); }
.su-title { margin: 6px 0 8px; font-size: 24px; line-height: 1.3; font-weight: 600; letter-spacing: .005em; }
.su-lead { margin: 0; max-width: 720px; font-size: 13px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-head-actions { display: flex; flex-wrap: wrap; gap: 8px; flex: 0 0 auto; }
.su-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dsw-alias-border-l2); background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-size: 13px; line-height: 1; cursor: pointer; white-space: nowrap; }
.su-btn:hover:not(:disabled) { border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-brand-primary); }
.su-btn:disabled { opacity: .55; cursor: default; }
.su-btn-primary { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.su-btn-primary:hover:not(:disabled) { color: var(--dsw-alias-bg-base); filter: brightness(1.06); }
.su-page button:focus-visible, .su-page a:focus-visible, .su-page input:focus-visible { outline: 2px solid var(--dsw-alias-brand-primary); outline-offset: 2px; }
.su-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 10px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.su-meta .su-link { color: var(--dsw-alias-brand-primary); }
.su-boundary { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 8px; padding: 9px 12px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dsw-alias-brand-primary); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-1)); font-size: 11.5px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-boundary-label { flex: none; font-weight: 600; color: var(--dsw-alias-label-primary); }
.su-warning { border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 48%, var(--dsw-alias-border-l1)); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 8%, transparent); color: var(--dsw-alias-label-primary); border-radius: 10px; padding: 9px 12px; font-size: 12.5px; line-height: 1.6; }
.su-stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.su-stats-note { margin: -8px 2px 0; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-stat { min-width: 0; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 12px; background: var(--dsw-alias-bg-layer-1); }
.su-stat-num { font-size: 26px; line-height: 1.1; font-weight: 600; font-variant-numeric: tabular-nums; }
.su-stat-label { margin-top: 5px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.su-stat[data-kind="new"] .su-stat-num { color: var(--dsw-alias-state-success-primary); }
.su-stat[data-kind="revised"] .su-stat-num { color: var(--dsw-alias-brand-primary); }
.su-stat[data-kind="abolished"] .su-stat-num { color: var(--dsw-alias-state-error-primary); }
.su-filters { display: flex; flex-direction: column; gap: 7px; padding: 12px 14px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.su-filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 6px 8px; min-width: 0; }
.su-filter-name { flex: none; width: 32px; font-size: 12px; color: var(--dsw-alias-label-secondary); }
.su-filter-hint { margin-left: 2px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.su-chips { display: flex; flex-wrap: wrap; gap: 4px; }
.su-chip { border: 1px solid transparent; border-radius: 999px; padding: 4px 10px; background: transparent; color: var(--dsw-alias-label-secondary); font-size: 12px; line-height: 1.5; cursor: pointer; white-space: nowrap; }
.su-chip:hover { background: color-mix(in srgb, var(--dsw-alias-label-primary) 6%, transparent); color: var(--dsw-alias-label-primary); }
.su-chip[aria-pressed="true"] { background: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); color: var(--dsw-alias-bg-base); }
.su-search { flex: 1 1 180px; min-width: 120px; max-width: 300px; height: 30px; margin-left: auto; padding: 0 10px; border: 1px solid var(--dsw-alias-border-l2); border-radius: 8px; background: var(--dsw-alias-bg-base); color: var(--dsw-alias-label-primary); font-size: 12.5px; }
.su-search::placeholder { color: var(--dsw-alias-label-secondary); opacity: .82; }
.su-results-line { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12px; color: var(--dsw-alias-label-secondary); padding: 0 2px; }
.su-layout { container-type: inline-size; display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px; }
.su-listcol { flex: 1 1 360px; min-width: 0; display: flex; flex-direction: column; gap: 14px; }
.su-detailcol { flex: 1 1 420px; min-width: 0; }
.su-day { margin-top: 3px; }
.su-day-head { display: flex; align-items: baseline; flex-wrap: wrap; gap: 6px 8px; margin: 0 2px 6px; }
.su-day-label { margin: 0; font-size: 12.5px; line-height: 1.5; font-weight: 600; }
.su-day-weekday { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.su-day-count { font-size: 11.5px; color: var(--dsw-alias-label-secondary); }
.su-day-rule { flex: 1 1 30px; height: 1px; background: var(--dsw-alias-border-l1); }
.su-items { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 6px; }
.su-item { display: flex; flex-direction: column; gap: 4px; width: 100%; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); color: inherit; text-align: left; font: inherit; cursor: pointer; }
.su-item:hover { border-color: var(--dsw-alias-border-l2); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-layer-1)); }
.su-item[aria-pressed="true"] { border-color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 8%, var(--dsw-alias-bg-layer-1)); box-shadow: inset 3px 0 0 var(--dsw-alias-brand-primary); }
.su-item-top { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 7px; min-width: 0; }
.su-code { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-item-title { font-size: 13.5px; line-height: 1.5; font-weight: 500; }
.su-item-meta { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 11px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-badge { display: inline-flex; align-items: center; flex: none; border: 1px solid transparent; border-radius: 999px; padding: 2px 7px; font-size: 10.5px; line-height: 1.45; font-weight: 500; white-space: nowrap; }
.su-badge-new { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent); }
.su-badge-revised { color: var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 11%, transparent); }
.su-badge-abolished { color: var(--dsw-alias-state-error-primary); background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 11%, transparent); }
.su-badge-pending { color: var(--dsw-alias-state-warn-primary); background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 38%, transparent); }
.su-badge-verified { color: var(--dsw-alias-state-success-primary); background: color-mix(in srgb, var(--dsw-alias-state-success-primary) 11%, transparent); border-color: color-mix(in srgb, var(--dsw-alias-state-success-primary) 34%, transparent); }
.su-badge-neutral { color: var(--dsw-alias-label-secondary); border-color: var(--dsw-alias-border-l1); background: transparent; }
.su-badge-disc { color: var(--dsw-alias-label-secondary); border-color: var(--dsw-alias-border-l1); background: transparent; }
.su-badge-src { color: var(--dsw-alias-label-secondary); background: color-mix(in srgb, var(--dsw-alias-label-secondary) 8%, transparent); }
.su-detail { position: sticky; top: 12px; max-height: calc(100vh - 24px); overflow-y: auto; padding: 16px 18px 20px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.su-detail-empty { color: var(--dsw-alias-label-secondary); }
.su-detail-top { min-width: 0; }
.su-detail-badges { display: flex; flex-wrap: wrap; gap: 5px 6px; align-items: center; }
.su-detail-code { margin-top: 8px; font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 12.5px; font-weight: 600; color: var(--dsw-alias-brand-primary); overflow-wrap: anywhere; }
.su-detail-title { margin: 5px 0 8px; font-size: 18px; line-height: 1.5; font-weight: 600; overflow-wrap: anywhere; }
.su-detail-links { display: flex; flex-wrap: wrap; gap: 5px 12px; font-size: 12px; line-height: 1.6; }
.su-link { color: var(--dsw-alias-brand-primary); text-decoration: none; overflow-wrap: anywhere; }
.su-link:hover { text-decoration: underline; }
.su-section { margin-top: 15px; padding-top: 13px; border-top: 1px solid var(--dsw-alias-border-l1); }
.su-section-title { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; margin: 0 0 7px; font-size: 12.5px; line-height: 1.5; font-weight: 600; letter-spacing: .01em; }
.su-section-note { margin: 0 0 8px; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-prose { margin: 0; font-size: 12.5px; line-height: 1.78; overflow-wrap: anywhere; }
.su-pending { padding: 9px 11px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-warn-primary) 42%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-warn-primary) 7%, transparent); font-size: 12px; line-height: 1.7; }
.su-pending-title { color: var(--dsw-alias-state-warn-primary); font-weight: 600; }
.su-neutral { padding: 9px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); font-size: 12px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-neutral .su-badge { margin-right: 5px; }
.su-verified-line { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; margin-top: 7px; font-size: 11px; color: var(--dsw-alias-label-secondary); }
.su-notes { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 5px; font-size: 12.5px; line-height: 1.7; }
.su-notes li::marker { color: var(--dsw-alias-brand-primary); }
.su-notes-pending { margin-top: 6px; font-size: 12px; }
.su-compare { border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; overflow: hidden; background: var(--dsw-alias-bg-base); }
.su-change-item { padding: 9px 10px; border-bottom: 1px solid var(--dsw-alias-border-l1); }
.su-change-item:last-child { border-bottom: 0; }
.su-change-text { margin: 0; font-size: 12px; line-height: 1.68; overflow-wrap: anywhere; }
.su-change-tag { display: inline-flex; margin-top: 5px; }
.su-more-row { display: flex; justify-content: center; margin-top: 9px; }
.su-more-row .su-btn { height: 28px; font-size: 12px; }
.su-load-more { display: flex; justify-content: center; padding: 4px 0 2px; }
.su-info-grid { display: grid; grid-template-columns: 92px minmax(0, 1fr); gap: 5px 10px; margin: 0; font-size: 12px; line-height: 1.62; }
.su-info-grid dt { margin: 0; color: var(--dsw-alias-label-secondary); }
.su-info-grid dd { margin: 0; overflow-wrap: anywhere; }
.su-caveat-list { margin: 7px 0 0; padding-left: 17px; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-caveat-label { font-weight: 600; color: var(--dsw-alias-state-warn-primary); }
.su-source-links { display: flex; flex-wrap: wrap; gap: 4px 12px; margin-top: 7px; font-size: 11.5px; line-height: 1.6; }
.su-empty { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 7px; min-height: 180px; padding: 26px 18px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 14px; text-align: center; color: var(--dsw-alias-label-secondary); background: var(--dsw-alias-bg-layer-1); }
.su-empty strong { font-size: 14px; font-weight: 600; color: var(--dsw-alias-label-primary); }
.su-empty p { margin: 0; max-width: 460px; font-size: 12.5px; line-height: 1.7; }
.su-state { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 11px; min-height: 260px; padding: 30px 18px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; text-align: center; background: var(--dsw-alias-bg-layer-1); }
.su-state strong { font-size: 14px; font-weight: 600; }
.su-state p { margin: 0; max-width: 500px; font-size: 12.5px; line-height: 1.7; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-spinner { width: 24px; height: 24px; border-radius: 50%; border: 2px solid var(--dsw-alias-border-l2); border-top-color: var(--dsw-alias-brand-primary); animation: su-spin .8s linear infinite; }
@keyframes su-spin { to { transform: rotate(360deg); } }
.su-footnote { padding: 1px 2px 0; font-size: 11px; line-height: 1.7; color: var(--dsw-alias-label-secondary); }
.su-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap; }
.su-stage { display: flex; align-items: center; gap: 8px; padding: 8px 11px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-layer-1); font-size: 12.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-spinner-sm { width: 14px; height: 14px; border-width: 2px; flex: none; }
.su-kb { display: flex; flex-direction: column; gap: 10px; padding: 14px 16px 16px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 14px; background: var(--dsw-alias-bg-layer-1); }
.su-kb-head { display: flex; flex-wrap: wrap; align-items: flex-start; justify-content: space-between; gap: 10px 18px; }
.su-kb-heading { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 12px; min-width: 0; flex: 1 1 auto; }
.su-kb-kicker { font-size: 11px; letter-spacing: .08em; text-transform: uppercase; font-weight: 600; color: var(--dsw-alias-brand-primary); }
.su-kb-title { margin: 0; font-size: 18px; line-height: 1.4; font-weight: 600; }
.su-kb-desc { margin: 0; max-width: 780px; font-size: 12.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-kb-help { margin: 0; max-width: 980px; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); }
.su-kb-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 7px; }
.su-kb-actions .su-btn { height: 28px; padding: 0 10px; font-size: 12px; }
.su-kb-state { display: inline-flex; align-items: center; gap: 6px; font-size: 11.5px; line-height: 1.5; color: var(--dsw-alias-label-secondary); }
.su-kb-state-dot { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--dsw-alias-state-success-primary); }
.su-kb-state[data-state="degraded"] .su-kb-state-dot { background: var(--dsw-alias-state-warn-primary); }
.su-kb-state[data-online="false"] .su-kb-state-dot { background: var(--dsw-alias-state-error-primary); }
.su-kb-stats { display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-primary); }
.su-kb-stats-detail { font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-meta { font-size: 11px; line-height: 1.6; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-caveat { margin: 0; padding: 6px 8px; border-left: 2px solid var(--dsw-alias-border-l2); font-size: 11px; line-height: 1.65; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-scope { margin: 0; font-size: 11.5px; line-height: 1.65; color: var(--dsw-alias-label-secondary); overflow-wrap: anywhere; }
.su-kb-details { border-top: 1px solid var(--dsw-alias-border-l1); padding-top: 8px; }
.su-kb-details > summary { cursor: pointer; width: fit-content; font-size: 12px; line-height: 1.6; color: var(--dsw-alias-label-secondary); user-select: none; }
.su-kb-details > summary:hover { color: var(--dsw-alias-brand-primary); }
.su-kb-details-body { display: flex; flex-direction: column; gap: 8px; padding-top: 9px; }
.su-kb-details-body .su-kb-desc { max-width: none; }
.su-kb-details-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.su-kb-details-actions .su-btn { height: 28px; padding: 0 10px; font-size: 12px; }
.su-kb-reminders { display: flex; flex-direction: column; gap: 8px; }
.su-kb-reminder { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 9px 14px; padding: 10px 12px; border: 1px solid var(--dsw-alias-border-l1); border-left: 3px solid var(--dsw-alias-brand-primary); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-brand-primary) 4%, var(--dsw-alias-bg-base)); }
.su-kb-reminder-main { min-width: 0; flex: 1 1 360px; display: flex; flex-direction: column; gap: 4px; }
.su-kb-reminder-lead { margin: 0; font-size: 13px; line-height: 1.65; font-weight: 600; overflow-wrap: anywhere; }
.su-kb-reminder-new { margin: 0; font-size: 12.5px; line-height: 1.6; overflow-wrap: anywhere; }
.su-kb-reminder-meta { display: flex; flex-wrap: wrap; gap: 3px 10px; font-size: 11.5px; line-height: 1.6; color: var(--dsw-alias-label-secondary); }
.su-kb-empty { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 3px 10px; padding: 10px 12px; border: 1px dashed var(--dsw-alias-border-l2); border-radius: 10px; color: var(--dsw-alias-label-secondary); font-size: 12.5px; line-height: 1.65; }
.su-kb-empty-time { font-size: 11px; line-height: 1.6; white-space: nowrap; }
.su-kb-empty strong { display: block; margin-bottom: 3px; color: var(--dsw-alias-label-primary); font-size: 13px; }
.su-kb-empty p { margin: 0; }
.su-kb-offline { padding: 10px 12px; border: 1px solid color-mix(in srgb, var(--dsw-alias-state-error-primary) 40%, var(--dsw-alias-border-l1)); border-radius: 10px; background: color-mix(in srgb, var(--dsw-alias-state-error-primary) 7%, transparent); font-size: 12.5px; line-height: 1.7; }
.su-kb-offline strong { display: block; margin-bottom: 3px; color: var(--dsw-alias-state-error-primary); }
.su-kb-offline p { margin: 3px 0 0; overflow-wrap: anywhere; }
.su-kb-toggle { border: 0; padding: 0; background: transparent; color: var(--dsw-alias-brand-primary); cursor: pointer; font: inherit; font-size: 11.5px; text-decoration: underline; }
.su-badge-kb { color: var(--dsw-alias-brand-primary); border-color: var(--dsw-alias-brand-primary); background: transparent; }
.su-kb-doc-list { display: flex; flex-direction: column; gap: 8px; }
.su-kb-doc { padding: 9px 10px; border: 1px solid var(--dsw-alias-border-l1); border-radius: 10px; background: var(--dsw-alias-bg-base); }
.su-kb-doc-title { margin: 0 0 5px; font-size: 12.5px; font-weight: 600; line-height: 1.6; overflow-wrap: anywhere; }
.su-kb-doc-grid { grid-template-columns: 74px minmax(0, 1fr); gap: 3px 8px; font-size: 11.5px; }
.su-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, "Liberation Mono", monospace; font-size: 11px; }
.su-kb-doc-links { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 12px; margin-top: 6px; font-size: 11.5px; line-height: 1.6; }
.su-kb-preview { margin: 7px 0 0; padding: 8px 9px; max-height: 300px; overflow: auto; white-space: pre-wrap; word-break: break-word; border: 1px solid var(--dsw-alias-border-l1); border-radius: 8px; background: var(--dsw-alias-bg-layer-1); color: var(--dsw-alias-label-primary); font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; line-height: 1.65; }
.su-kb-preview-note { margin: 5px 0 0; font-size: 11px; line-height: 1.55; color: var(--dsw-alias-label-secondary); }
.su-section-highlight { border-radius: 10px; box-shadow: 0 0 0 2px var(--dsw-alias-brand-primary); background: color-mix(in srgb, var(--dsw-alias-brand-primary) 5%, transparent); scroll-margin-top: 12px; }
@container (max-width: ${STACKED_MAX_WIDTH}px) { .su-detail { position: static; max-height: none; } }
@media (max-width: 640px) {
  .su-stats { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .su-title { font-size: 21px; }
  .su-filter-name { width: 100%; }
  .su-search { max-width: none; margin-left: 0; flex-basis: 100%; }
  .su-info-grid { grid-template-columns: 82px minmax(0, 1fr); }
}
@media (prefers-reduced-motion: reduce) { .su-spinner { animation: none; } .su-page * { transition: none !important; scroll-behavior: auto !important; } }
`

  /** @param {string} s */
  function cx(...s) { return s.filter(Boolean).join(' ') }

  function fmtDay(ms) {
    if (typeof ms !== 'number' || !Number.isFinite(ms) || ms <= 0) return ''
    return new Date(ms + 8 * 60 * 60 * 1000).toISOString().slice(0, 10)
  }

  function addDays(day, delta) {
    const p = day.split('-').map(Number)
    return new Date(Date.UTC(p[0], p[1] - 1, p[2]) + delta * 86400000).toISOString().slice(0, 10)
  }

  function currentLang() {
    try { return (typeof document !== 'undefined' && document.documentElement.lang) || undefined } catch { return undefined }
  }

  function fmtTime(iso) {
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return String(iso || '')
    try {
      return d.toLocaleString(currentLang(), { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    } catch { return String(iso || '') }
  }

  function fmtDateTime(iso) {
    if (!iso) return '—'
    const d = new Date(iso)
    if (Number.isNaN(d.getTime())) return String(iso)
    try {
      return d.toLocaleString(currentLang(), { year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false })
    } catch { return String(iso) }
  }

  function weekdayOf(day) {
    if (!day) return ''
    try { return new Intl.DateTimeFormat(currentLang(), { weekday: 'short', timeZone: 'UTC' }).format(new Date(day + 'T00:00:00Z')) } catch { return '' }
  }

  function SidebarIcon({ size }) {
    const s = typeof size === 'number' && size > 0 ? size : 18
    return (
      <svg width={s} height={s} viewBox="0 0 36 36" fill="none" aria-hidden="true" focusable="false" style={{ display: 'block', flex: 'none' }}>
        <path d="M9.3 4.6h11.1l8 8.1V29.8a1.6 1.6 0 0 1-1.6 1.6H9.3a1.6 1.6 0 0 1-1.6-1.6V6.2a1.6 1.6 0 0 1 1.6-1.6Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M20.2 4.8v6.2a1.6 1.6 0 0 0 1.6 1.6h6.2" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M18.7 14.2 13.9 21h3.7l-1 5.2 5-7.1h-3.8l.9-4.9Z" fill="currentColor" />
        <path d="M12.5 29.3h8.6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    )
  }

  function typeLabel(t, type) {
    return type === 'new' ? t('typeNew') : type === 'revised' ? t('typeRevised') : t('typeAbolished')
  }

  function hasVerifiedContent(v) {
    if (!v || v.pendingReason) return false
    const hasChanges = Array.isArray(v.changes) && v.changes.length > 0
    const hasSummary = typeof v.summary === 'string' && v.summary.trim() !== ''
    return hasChanges || hasSummary
  }

  function disciplineLabel(t, id) {
    return id === 'electrical' ? t('specialtyElectrical') : id === 'civil' ? t('specialtyCivil') : t('specialtyGeneral')
  }

  function sourceLabelFor(t, source) {
    return source === 'gb' ? t('sourceGb') : source === 'mohurd' ? t('sourceMohurd') : t('sourceHbba')
  }

  function ChangeTypeBadge({ type, t }) {
    return <span className={cx('su-badge', type === 'new' ? 'su-badge-new' : type === 'revised' ? 'su-badge-revised' : 'su-badge-abolished')}>{typeLabel(t, type)}</span>
  }

  function DisciplineBadge({ id, t }) {
    return <span className="su-badge su-badge-disc">{disciplineLabel(t, id)}</span>
  }

  function Choice({ active, onClick, children }) {
    return <button type="button" className="su-chip" aria-pressed={active ? 'true' : 'false'} onClick={onClick}>{children}</button>
  }

  function StatCard({ kind, value, label }) {
    return (
      <div className="su-stat" data-kind={kind}>
        <div className="su-stat-num">{value}</div>
        <div className="su-stat-label">{label}</div>
      </div>
    )
  }

  function LoadingState({ title, hint }) {
    return (
      <div className="su-state" role="status" aria-live="polite">
        <div className="su-spinner" aria-hidden="true" />
        <strong>{title}</strong>
        <p>{hint}</p>
      </div>
    )
  }

  function ErrorState({ t, message, onRetry }) {
    return (
      <div className="su-state" role="alert">
        <strong>{t('loadError')}</strong>
        <p>{t('loadErrorHint')}</p>
        {message ? <p>{message}</p> : null}
        <button type="button" className="su-btn" onClick={onRetry}>{t('retry')}</button>
      </div>
    )
  }

  const KB_STATE_KEYS = {
    online: 'kbStateOnline',
    degraded: 'kbStateDegraded',
    disconnected: 'kbStateDisconnected',
    timeout: 'kbStateTimeout',
    'not-found': 'kbStateNotFound',
    'http-error': 'kbStateHttpError',
    'invalid-response': 'kbStateInvalidResponse',
    'api-error': 'kbStateApiError',
    'invalid-config': 'kbStateInvalidConfig',
    'network-error': 'kbStateNetworkError',
    'not-scanned': 'kbStateNotScanned',
    'scan-failed': 'kbStateScanFailed',
  }

  function kbStateLabel(t, state) {
    return t(KB_STATE_KEYS[state] || 'kbStateUnknown')
  }

  function stageTextFor(t, busy, stage) {
    if (!busy) return ''
    if (stage === 'kb') return busy === 'kb-full' ? t('stageKbFullScan') : t('stageKbScan')
    if (stage === 'official') return t('stageOfficialQuery')
    if (stage === 'match') return t('stageKbMatching')
    return ''
  }

  function KbDocList({ docs, t, kbBaseUrl, preview, onPreviewDoc, onClosePreview }) {
    return (
      <div className="su-kb-doc-list">
        {docs.map(doc => {
          const active = !!(preview && preview.docId === doc.docId)
          const hash = doc.contentHashShort || t('kbHashMissing')
          const group = doc.groupName || (doc.groupId ? doc.groupId : t('kbUngrouped'))
          const mdHref = kbBaseUrl ? `${kbBaseUrl}/api/v1/documents/${encodeURIComponent(doc.docId)}/markdown` : null
          return (
            <div className="su-kb-doc" key={doc.docId}>
              <p className="su-kb-doc-title">{doc.title}</p>
              <dl className="su-info-grid su-kb-doc-grid">
                <dt>{t('kbDocId')}</dt><dd className="su-mono">{doc.docId}</dd>
                <dt>{t('kbGroupLabel')}</dt><dd>{group}</dd>
                <dt>{t('kbPagesLabel')}</dt><dd>{doc.pages}</dd>
                <dt>{t('kbLastUpdated')}</dt><dd>{fmtDateTime(doc.updatedAt)}</dd>
                <dt>{t('kbHashLabel')}</dt>
                <dd className="su-mono">{hash}{doc.hashState === 'stale' ? ` · ${t('kbHashStaleLabel')}` : ''}</dd>
              </dl>
              <div className="su-kb-doc-links">
                {mdHref ? <a className="su-link" href={mdHref} target="_blank" rel="noreferrer noopener">{t('kbOpenMarkdown')} ↗</a> : null}
                <button type="button" className="su-kb-toggle" aria-expanded={active ? 'true' : 'false'} onClick={active ? onClosePreview : () => onPreviewDoc(doc.docId)}>
                  {active ? t('kbPreviewClose') : t('kbPreviewOpen')}
                </button>
              </div>
              {active && preview.loading ? <p className="su-kb-preview-note">{t('kbPreviewLoading')}</p> : null}
              {active && preview.error ? <div className="su-pending"><span className="su-pending-title">{t('pendingBadge')}</span> {t('kbPreviewError', { message: preview.error })}</div> : null}
              {active && preview.data ? (
                <>
                  <pre className="su-kb-preview">{preview.data.preview}{preview.data.truncated ? '\n…' : ''}</pre>
                  <p className="su-kb-preview-note">{t('kbPreviewMeta', { shown: preview.data.preview.length, total: preview.data.totalChars })}</p>
                  <p className="su-kb-preview-note">{t('kbPreviewVersion', {
                    time: fmtTime(preview.data.fetchedAt),
                    hash: preview.data.contentHashShort || doc.contentHashShort || t('kbHashMissing'),
                    scanTime: preview.data.ledgerScannedAt ? fmtTime(preview.data.ledgerScannedAt) : t('kbHashMissing'),
                  })}</p>
                </>
              ) : null}
            </div>
          )
        })}
      </div>
    )
  }

  function KbReminderSection({ t, kb, busy, kbScanError, onRescan, onFullRescan, onViewReminder }) {
    const [detailsOpen, setDetailsOpen] = React.useState(false)
    const status = kb && kb.status ? kb.status : { state: 'not-scanned', error: null }
    const state = status.state || 'not-scanned'
    const online = state === 'online' || state === 'degraded'
    const summary = kb && kb.summary ? kb.summary : null
    const counts = summary && summary.counts ? summary.counts : null
    const reminders = kb && Array.isArray(kb.reminders) ? kb.reminders : []
    const hasLedger = !!(summary && summary.exists && counts)
    const statusWarnings = Array.isArray(status.warnings)
      ? status.warnings.map(w => w && typeof w === 'object' ? (w.message || w.code || '') : String(w ?? '')).filter(Boolean)
      : []
    const summaryWarnings = summary && Array.isArray(summary.warnings) ? summary.warnings : []
    const hasHashFailures = !!(counts && counts.hashFailures > 0)
    const codeCount = counts && Number.isFinite(Number(counts.uniqueStandardCodes)) ? Number(counts.uniqueStandardCodes) : null
    const stateText = state === 'online'
      ? (codeCount !== null ? t('kbCompactOnline', { codes: codeCount }) : t('kbStateOnline'))
      : state === 'degraded'
        ? (codeCount !== null ? t('kbCompactDegraded', { codes: codeCount }) : t('kbStateDegraded'))
        : kbStateLabel(t, state)
    const statusErrorMessage = status.error && status.error.message ? status.error.message : ''
    const errorPhase = status.error && status.error.phase
    const phaseLabel = errorPhase === 'ledger-read'
      ? t('kbErrPhaseLedgerRead')
      : errorPhase === 'ledger-write' ? t('kbErrPhaseLedgerWrite') : ''
    const offlineDetail = phaseLabel ? `${phaseLabel}：${statusErrorMessage || kbStateLabel(t, state)}` : (statusErrorMessage || kbStateLabel(t, state))
    const showKbScanError = !!kbScanError && kbScanError !== statusErrorMessage
    const showVisibleWarning = online && hasLedger && (state === 'degraded' || hasHashFailures || statusWarnings.length > 0 || summaryWarnings.length > 0)
    const connectionBits = ['SpecFlow', status.version, status.baseUrl].filter(Boolean).join(' · ')

    const detailsBody = detailsOpen ? (
      <div className="su-kb-details-body">
        <p className="su-kb-desc">{t('kbDescription')}</p>
        {hasLedger ? (
          <>
            <div className="su-kb-stats">
              {t('kbDetailsCounts', {
                ready: counts.readyDocuments || 0,
                standard: counts.standardDocuments || 0,
                codes: counts.uniqueStandardCodes || 0,
                other: counts.nonStandardDocuments || 0,
                nonReady: counts.nonReadySkipped || 0,
                duplicates: counts.duplicateStandardDocuments || 0,
              })}
            </div>
            <div className="su-kb-meta">
              {t('kbDetailsDiff', {
                added: counts.added || 0,
                contentChanged: counts.contentChanged || 0,
                removed: counts.removed || 0,
                metadataChanged: counts.metadataChanged || 0,
              })}{summary.baseline ? ` · ${t('kbDetailsBaselineTag')}` : ''}
            </div>
            <div className="su-kb-meta">
              {summary.previousFingerprint && summary.previousFingerprint !== summary.fingerprint
                ? t('kbFingerprintChangedLine', { prev: String(summary.previousFingerprint).slice(0, 12), fp: String(summary.fingerprint || '').slice(0, 12), time: fmtTime(summary.scannedAt) })
                : t('kbFingerprintLine', { fp: String(summary.fingerprint || '').slice(0, 12), time: fmtTime(summary.scannedAt) })}
            </div>
            {kb && kb.matchSummary && kb.matchSummary.sameCodeItems > 0
              ? <div className="su-kb-meta">{t('kbSameCountSummary', { n: kb.matchSummary.sameCodeItems })}</div>
              : null}
          </>
        ) : null}
        {kb && kb.ledgerPath ? <div className="su-kb-meta">{t('kbLedgerPath', { path: kb.ledgerPath })}</div> : null}
        {connectionBits ? <div className="su-kb-meta">{connectionBits}</div> : null}
        <p className="su-kb-help">{t('kbRescanHelp')}</p>
        <div className="su-kb-details-actions">
          <button type="button" className="su-btn" onClick={onRescan} disabled={!!busy}>
            {busy === 'kb' ? t('kbRescanning') : t('kbRescan')}
          </button>
          <button type="button" className="su-btn" onClick={onFullRescan} disabled={!!busy}>
            {busy === 'kb-full' ? t('kbRescanning') : t('kbFullRescan')}
          </button>
        </div>
        <p className="su-kb-scope">{t('boundaryDetail')}</p>
        <p className="su-kb-caveat">{t('kbAuthorityNote')}</p>
      </div>
    ) : null

    return (
      <section className="su-kb" aria-labelledby="su-kb-title">
        <div className="su-kb-head">
          <div className="su-kb-heading">
            <h2 className="su-kb-title" id="su-kb-title">{t('kbTitle')}</h2>
            <span className="su-kb-state" data-state={state} data-online={online ? 'true' : 'false'}>
              <span className="su-kb-state-dot" aria-hidden="true" />
              {stateText}
            </span>
          </div>
          <div className="su-kb-actions">
            <button type="button" className="su-btn" onClick={onRescan} disabled={!!busy}>
              {busy === 'kb' ? t('kbRescanning') : t('kbRescanShort')}
            </button>
          </div>
        </div>

        {showKbScanError ? <div className="su-warning" role="status">{t('kbScanRpcError', { message: kbScanError })}</div> : null}
        {statusWarnings.map((w, i) => <div className="su-warning" role="status" key={'status-warning-' + i}>{w}</div>)}
        {state === 'degraded' && statusWarnings.length === 0 && status.error
          ? <div className="su-warning" role="status">{status.error.message}</div>
          : null}

        {!online ? (
          <div className="su-kb-offline" role="alert">
            <strong>{state === 'scan-failed' ? t('kbScanFailedTitle') : t('kbOfflineTitle')}</strong>
            <p>{state === 'scan-failed' ? t('kbScanFailedHint') : t('kbOfflineHint')}</p>
            <p>{t('kbOfflineError', { message: offlineDetail })}</p>
            {status.baseUrl ? <p className="su-kb-meta">{t('kbOfflineEndpoint', { baseUrl: status.baseUrl })}</p> : null}
            {hasLedger ? (
              <p className="su-kb-meta">{t('kbOfflineLast', { time: fmtTime(summary.scannedAt), ready: counts.readyDocuments || 0, standard: counts.standardDocuments || 0 })}</p>
            ) : (
              <p className="su-kb-meta">{t('kbOfflineNoLedger')}</p>
            )}
          </div>
        ) : (
          <>
            {summaryWarnings.map((w, i) => (
              <div className="su-warning" role="status" key={i}>{w && w.message ? w.message : String(w)}</div>
            ))}
            {hasHashFailures ? <div className="su-warning" role="status">{t('kbHashFailures', { n: counts.hashFailures })}</div> : null}
            {showVisibleWarning ? (
              <div className="su-kb-meta">{t('kbOfflineLast', { time: fmtTime(summary.scannedAt), ready: counts.readyDocuments || 0, standard: counts.standardDocuments || 0 })}</div>
            ) : null}

            {!hasLedger ? (
              <div className="su-kb-offline" role="alert">
                <strong>{t('kbNoLedgerTitle')}</strong>
                <p>{t('kbNoLedgerHint')}</p>
              </div>
            ) : null}

            {hasLedger && reminders.length > 0 ? (
              <div className="su-kb-reminders">
                {reminders.map(rem => (
                  <article className="su-kb-reminder" key={rem.id}>
                    <div className="su-kb-reminder-main">
                      <p className="su-kb-reminder-lead">{t('kbReminderShortLead', { oldTitle: rem.oldTitle })}</p>
                      <p className="su-kb-reminder-new">{t('kbReminderShortNew', { code: rem.officialCode, title: rem.officialTitle })}</p>
                      {fmtDay(rem.effectiveAt) ? <p className="su-kb-reminder-meta">{t('kbReminderShortEffective', { date: fmtDay(rem.effectiveAt) })}</p> : null}
                    </div>
                    <button type="button" className="su-btn su-btn-primary" onClick={() => onViewReminder(rem)}>{t('kbViewCompare')}</button>
                  </article>
                ))}
              </div>
            ) : null}

            {hasLedger && reminders.length === 0 ? (
              hasHashFailures ? (
                <div className="su-pending">
                  <span className="su-pending-title">{t('pendingBadge')}</span> {t('kbPartialEmpty', { n: counts.hashFailures })}
                </div>
              ) : (
                <div className="su-kb-empty">
                  <span>{t('kbNoRemindersShort')}</span>
                  <span className="su-kb-empty-time">{t('kbScannedAtShort', { time: fmtTime(summary.scannedAt) })}</span>
                </div>
              )
            ) : null}
          </>
        )}

        <details
          className="su-kb-details"
          open={detailsOpen}
          onToggle={event => {
            const next = !!event.currentTarget.open
            setDetailsOpen(prev => prev === next ? prev : next)
          }}
        >
          <summary
            aria-expanded={detailsOpen ? 'true' : 'false'}
            onClick={event => { event.preventDefault(); setDetailsOpen(open => !open) }}
          >
            {t('kbDetailsSummary')}
          </summary>
          {detailsBody}
        </details>
      </section>
    )
  }

  function EmptyDetail({ t }) {
    return (
      <aside className="su-detail su-detail-empty" aria-label={t('detailAria')}>
        <div className="su-empty" style={{ border: 0, minHeight: 160, padding: 8, background: 'transparent' }}>
          <strong>{t('detailEmptyTitle')}</strong>
          <p>{t('detailEmptyHint')}</p>
        </div>
      </aside>
    )
  }

  function InfoRow({ label, children }) {
    return (
      <>
        <dt>{label}</dt>
        <dd>{children}</dd>
      </>
    )
  }

  function DetailPanel({ item, t, detailState, onRetryDetail, showAllChanges, onToggleChanges, kb, preview, onPreviewDoc, onClosePreview, compareRef, highlightCompare }) {
    if (!item) return <EmptyDetail t={t} />
    const v = item.verified
    const verified = hasVerifiedContent(v)
    const dState = detailState && detailState.pk === item.pk ? detailState : { loading: true, data: null, error: null }
    const d = dState.data || {}
    const kbStatus = kb && kb.status ? kb.status : null
    const kbOnline = !!kbStatus && (kbStatus.state === 'online' || kbStatus.state === 'degraded')
    const kbSummary = kb && kb.summary ? kb.summary : null
    const kbStale = !kbOnline && !!(kbSummary && kbSummary.exists)
    const kbBaseUrl = kbStatus && kbStatus.baseUrl ? kbStatus.baseUrl : null
    const kbMatch = kb && kb.byOfficialPk ? kb.byOfficialPk[item.pk] : null
    const oldKbDocs = kbMatch && Array.isArray(kbMatch.oldDocs) ? kbMatch.oldDocs : []
    const sameKbDocs = kbMatch && Array.isArray(kbMatch.sameDocs) ? kbMatch.sameDocs : []

    const now = Date.now()
    const soon = item.changeType !== 'abolished' && item.effectiveAt && item.effectiveAt > now
    const statusText = item.changeType === 'abolished' ? t('statusAbolished') : soon ? t('statusSoon') : t('statusCurrent')

    const changes = v && Array.isArray(v.changes) ? v.changes : []
    const hasChanges = changes.length > 0
    const VISIBLE_CHANGES = 5
    const changesShown = showAllChanges ? changes : changes.slice(0, VISIBLE_CHANGES)

    const notes = v && Array.isArray(v.notes) ? v.notes : []
    const hasNotes = notes.length > 0

    const compareBlock = item.changeType !== 'revised'
      ? <div className="su-neutral"><span className="su-badge su-badge-neutral">{t('notApplicableBadge')}</span>{item.changeType === 'new' ? t('compareNotApplicableNew') : t('compareNotApplicableAbolished')}</div>
      : hasChanges
        ? (
          <>
            <p className="su-section-note">{t('compareExplain')}</p>
            <div className="su-compare">
              {changesShown.map((c, i) => (
                <div className="su-change-item" key={i}>
                  <p className="su-change-text">{c.text}</p>
                  <span className="su-badge su-badge-pending su-change-tag">{t('compareOldPending')}</span>
                </div>
              ))}
            </div>
            {changes.length > VISIBLE_CHANGES ? (
              <div className="su-more-row">
                <button type="button" className="su-btn" onClick={onToggleChanges}>
                  {showAllChanges ? t('compareShowLess') : t('compareShowAll', { n: changes.length })}
                </button>
              </div>
            ) : null}
          </>
        )
        : (
          <div className="su-pending">
            <span className="su-pending-title">{t('pendingBadge')}</span> {v && v.pendingReason ? v.pendingReason : t('comparePending')}
          </div>
        )

    const summaryBlock = item.changeType === 'revised' && verified && v.summary
      ? (
        <>
          <p className="su-prose">{v.summary}</p>
          <div className="su-verified-line">
            <span className="su-badge su-badge-verified">{t('verifiedBadge')}</span>
            <span>{v.verifiedAt}</span>
            {hasChanges ? <span>{t('verifiedChanges', { n: changes.length })}</span> : null}
          </div>
        </>
      )
      : item.changeType === 'revised'
        ? (
          <div className="su-pending">
            <span className="su-pending-title">{t('pendingBadge')}</span> {v && v.pendingReason ? v.pendingReason : t('summaryPending')}
          </div>
        )
        : (
          <div className="su-pending">
            <span className="su-pending-title">{t('pendingBadge')}</span> {item.changeType === 'new' ? t('summaryNew') : t('summaryAbolished')}
          </div>
        )

    const notesBlock = verified && hasNotes
      ? (
        <>
          <p className="su-section-note">{t('notesExplain')}</p>
          <ul className="su-notes">
            {notes.map((note, i) => <li key={i}>{note}</li>)}
          </ul>
        </>
      )
      : item.changeType === 'revised' && v && (v.pendingReason || hasNotes)
        ? (
          <div className="su-pending">
            <div>
              <span className="su-pending-title">{t('pendingBadge')}</span>{' '}
              {v.pendingReason || t('notesPending')}
            </div>
            {hasNotes ? (
              <ul className="su-notes su-notes-pending">
                {notes.map((note, i) => <li key={i}>{note}</li>)}
              </ul>
            ) : null}
          </div>
        )
        : (
          <div className="su-pending">
            <span className="su-pending-title">{t('pendingBadge')}</span>{' '}
            {item.changeType === 'new' ? t('notesPendingNew') : item.changeType === 'abolished' ? t('notesPendingAbolished') : t('notesPending')}
          </div>
        )

    return (
      <aside className="su-detail" aria-label={t('detailAria')}>
        <div className="su-detail-top">
          <div className="su-detail-badges">
            <ChangeTypeBadge type={item.changeType} t={t} />
            <span className="su-badge su-badge-src">{sourceLabelFor(t, item.source)}</span>
            {(item.disciplines || []).map(id => <DisciplineBadge key={id} id={id} t={t} />)}
            {item.eventDay ? <span className="su-badge su-badge-disc">{item.eventDay}</span> : null}
          </div>
          <div className="su-detail-code">{item.code}</div>
          <h2 className="su-detail-title">{item.title}</h2>
          <div className="su-detail-links">
            <a className="su-link" href={item.detailUrl} target="_blank" rel="noreferrer noopener">{t('officialDetail')} ↗</a>
            {d.fullTextAvailable ? <a className="su-link" href={item.onlineUrl} target="_blank" rel="noreferrer noopener">{t('officialFullText')} ↗</a> : null}
            {v && v.pdfUrl ? <a className="su-link" href={v.pdfUrl} target="_blank" rel="noreferrer noopener">{t('officialPdf')} ↗</a> : null}
          </div>
        </div>

        <section className="su-section">
          <h3 className="su-section-title">{t('blockSummary')}</h3>
          {summaryBlock}
        </section>

        <section className={cx('su-section', highlightCompare ? 'su-section-highlight' : '')} ref={compareRef}>
          <h3 className="su-section-title">{t('blockCompare')}</h3>
          {compareBlock}
        </section>

        <section className="su-section">
          <h3 className="su-section-title">{t('blockNotes')}</h3>
          {notesBlock}
        </section>

        <section className="su-section">
          <h3 className="su-section-title">{t('kbOldSectionTitle')}</h3>
          {kbStale ? (
            <div className="su-pending">
              <span className="su-pending-title">{t('pendingBadge')}</span> {t('kbStaleLedgerNote', { time: fmtTime(kbSummary.scannedAt) })}
            </div>
          ) : null}
          {oldKbDocs.length > 0 ? (
            <KbDocList docs={oldKbDocs} t={t} kbBaseUrl={kbBaseUrl} preview={preview} onPreviewDoc={onPreviewDoc} onClosePreview={onClosePreview} />
          ) : kbStale ? null : (
            <p className="su-section-note">{kbOnline ? t('kbNoOldDoc') : t('kbNoOldDocOffline')}</p>
          )}
          {sameKbDocs.length > 0 ? (
            <>
              <p className="su-section-note" style={{ marginTop: 9, marginBottom: 6 }}>{t('kbSameEditionTitle')} · {sameKbDocs.length}</p>
              <KbDocList docs={sameKbDocs} t={t} kbBaseUrl={kbBaseUrl} preview={preview} onPreviewDoc={onPreviewDoc} onClosePreview={onClosePreview} />
            </>
          ) : null}
        </section>

        <section className="su-section">
          <h3 className="su-section-title">{t('blockScope')}</h3>
          {dState.loading
            ? <p className="su-section-note">{t('detailLoading')}</p>
            : dState.error
              ? <div className="su-pending"><span className="su-pending-title">{t('pendingBadge')}</span> {t('detailError')}</div>
              : <p className="su-prose">{d.scope || '—'}</p>}
        </section>

        <section className="su-section">
          <h3 className="su-section-title">{t('blockOfficial')}</h3>
          <dl className="su-info-grid">
            <InfoRow label={t('published')}>{fmtDay(item.issuedAt) || '—'}</InfoRow>
            <InfoRow label={t('effective')}>{fmtDay(item.effectiveAt) || '—'}{soon ? <span> · {t('soon')}</span> : null}</InfoRow>
            {item.changeType === 'abolished'
              ? <InfoRow label={t('repealed')}>{fmtDay(item.repealedAt) || fmtDay(item.eventDate) || '—'}</InfoRow>
              : <InfoRow label={t('filed')}>{fmtDay(item.filedAt) || '—'}</InfoRow>}
            {item.replaceCodes ? <InfoRow label={t('replaces')}>{item.replaceCodes}</InfoRow> : null}
            <InfoRow label={t('status')}>{statusText}</InfoRow>
            <InfoRow label={t('dept')}>{d.approver || item.department || '—'}</InfoRow>
            {d.standardKind ? <InfoRow label={t('standardKind')}>{d.standardKind}</InfoRow> : null}
            {d.industryClass ? <InfoRow label={t('industryClass')}>{d.industryClass}</InfoRow> : null}
            {(d.ccs || d.ics) ? <InfoRow label="CCS / ICS">{[d.ccs, d.ics].filter(Boolean).join(' / ') || '—'}</InfoRow> : null}
            {d.filingNo || item.recordNo ? <InfoRow label={t('filingNo')}>{d.filingNo || item.recordNo}</InfoRow> : null}
            {d.draftingUnits ? <InfoRow label={t('draftingUnits')}>{d.draftingUnits}</InfoRow> : null}
          </dl>
          {dState.loading ? <p className="su-section-note" style={{ marginTop: 8 }}>{t('detailLoading')}</p> : null}
          {dState.error ? (
            <p className="su-section-note" style={{ marginTop: 8 }}>
              {t('detailError')}{' '}
              <button type="button" className="su-link" style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', font: 'inherit' }} onClick={onRetryDetail}>{t('detailRetry')}</button>
            </p>
          ) : null}
        </section>

        <section className="su-section">
          <h3 className="su-section-title">{t('blockEvidence')}</h3>
          <p className="su-section-note">{verified ? t('evidenceVerified', { date: v.verifiedAt }) : t('evidencePending')}</p>
          {v && Array.isArray(v.caveats) && v.caveats.length > 0 ? (
            <ul className="su-caveat-list">
              {v.caveats.map((c, i) => <li key={i}><span className="su-caveat-label">{t('caveatLabel')}：</span>{c}</li>)}
            </ul>
          ) : null}
          <div className="su-source-links">
            <a className="su-link" href={item.detailUrl} target="_blank" rel="noreferrer noopener">{t('officialDetail')} ↗</a>
            {v && v.pdfUrl ? <a className="su-link" href={v.pdfUrl} target="_blank" rel="noreferrer noopener">{t('officialPdf')} ↗</a> : null}
          </div>
        </section>
      </aside>
    )
  }

  function Page(props) {
    const t = props.t
    const rpc = props.rpc
    const goBack = props.goBack

    const [snapshot, setSnapshot] = React.useState(null)
    const [busy, setBusy] = React.useState('initial')
    const [stage, setStage] = React.useState('kb')
    const [loadError, setLoadError] = React.useState(null)
    const [kbScanError, setKbScanError] = React.useState(null)
    const detailCacheRef = React.useRef(new Map())
    const detailRef = React.useRef(null)
    const compareRef = React.useRef(null)
    const runIdRef = React.useRef(0)
    const initStartedRef = React.useRef(false)
    const previewSeqRef = React.useRef(0)
    const pendingFocusRef = React.useRef(null)

    const [specialty, setSpecialty] = React.useState('all')
    const [range, setRange] = React.useState('365')
    const [type, setType] = React.useState('all')
    const [query, setQuery] = React.useState('')
    const [selectedPk, setSelectedPk] = React.useState(null)
    const [visibleCount, setVisibleCount] = React.useState(20)
    const [showAllChanges, setShowAllChanges] = React.useState(false)
    const [detailState, setDetailState] = React.useState(null)
    const [detailTry, setDetailTry] = React.useState(0)
    const [previewState, setPreviewState] = React.useState(null)
    const [highlightPk, setHighlightPk] = React.useState(null)
    const [focusTick, setFocusTick] = React.useState(0)
    const [adjustNotice, setAdjustNotice] = React.useState(false)

    const loading = busy !== null

    async function runFlow(kind) {
      const runId = ++runIdRef.current
      setBusy(kind)
      setStage('kb')
      setLoadError(null)
      setKbScanError(null)
      try {
        let kbResult = null
        try {
          kbResult = await rpc('kb-scan', { full: kind === 'kb-full' })
        } catch (error) {
          if (runId === runIdRef.current) setKbScanError(error && error.message ? error.message : String(error))
        }
        if (runId !== runIdRef.current) return
        if (kbResult && !kbResult.ok) {
          setKbScanError(kbResult.error && kbResult.error.message ? kbResult.error.message : 'request failed')
        } else if (kbResult && kbResult.value && kbResult.value.ok === false && kbResult.value.error) {
          setKbScanError(kbResult.value.error.message || 'knowledge-base scan failed')
        }
        const kbOnly = kind === 'kb' || kind === 'kb-full'
        setStage(kbOnly ? 'match' : 'official')
        let snapResult = null
        try {
          // A knowledge-base-only rescan recomputes matches from the snapshot
          // already cached in the Host. It must not hit the public source,
          // even when the cached snapshot is from an earlier calendar day.
          snapResult = kbOnly ? await rpc('kb-match', {}) : await rpc('snapshot', { refresh: kind === 'refresh' })
        } catch (error) {
          if (runId === runIdRef.current) setLoadError(error && error.message ? error.message : String(error))
        }
        if (runId !== runIdRef.current) return
        if (snapResult && snapResult.ok) {
          setSnapshot(snapResult.value)
          setLoadError(null)
        } else if (snapResult) {
          setLoadError(snapResult.error && snapResult.error.message ? snapResult.error.message : 'request failed')
        }
      } finally {
        if (runId === runIdRef.current) {
          setBusy(null)
          setStage('idle')
        }
      }
    }

    React.useEffect(() => {
      if (initStartedRef.current) return
      initStartedRef.current = true
      void runFlow('initial')
    }, [])

    const items = snapshot && Array.isArray(snapshot.items) ? snapshot.items : []
    const today = snapshot && typeof snapshot.today === 'string' ? snapshot.today : ''
    const normalizedQuery = query.trim().toLowerCase()

    const cutoff = range === 'all' || !today ? '' : addDays(today, -(Number(range) - 1))

    const baseFiltered = React.useMemo(() => {
      return items.filter(it => {
        if (specialty !== 'all' && !(it.disciplines || []).includes(specialty)) return false
        if (cutoff && !(it.eventDay && it.eventDay >= cutoff)) return false
        if (normalizedQuery) {
          const code = String(it.code || '').toLowerCase()
          const title = String(it.title || '').toLowerCase()
          if (!code.includes(normalizedQuery) && !title.includes(normalizedQuery)) return false
        }
        return true
      })
    }, [items, specialty, cutoff, normalizedQuery])

    const filtered = React.useMemo(
      () => baseFiltered.filter(it => type === 'all' || it.changeType === type),
      [baseFiltered, type],
    )

    const groups = React.useMemo(() => {
      const out = []
      for (const it of filtered) {
        const day = it.eventDay || ''
        const last = out[out.length - 1]
        if (!last || last.day !== day) out.push({ day, items: [it] })
        else last.items.push(it)
      }
      return out
    }, [filtered])

    const stats = React.useMemo(() => {
      const counts = { total: baseFiltered.length, new: 0, revised: 0, abolished: 0 }
      for (const it of baseFiltered) {
        if (it.changeType === 'new') counts.new += 1
        else if (it.changeType === 'revised') counts.revised += 1
        else if (it.changeType === 'abolished') counts.abolished += 1
      }
      return counts
    }, [baseFiltered])

    const selectedItem = React.useMemo(
      () => filtered.find(it => it.pk === selectedPk) || null,
      [filtered, selectedPk],
    )

    React.useEffect(() => {
      if (filtered.length === 0) {
        if (selectedPk !== null) setSelectedPk(null)
        return
      }
      if (!filtered.some(it => it.pk === selectedPk)) setSelectedPk(filtered[0].pk)
    }, [filtered, selectedPk])

    React.useEffect(() => {
      const pending = pendingFocusRef.current
      if (pending) {
        pendingFocusRef.current = null
        const index = filtered.findIndex(it => it.pk === pending)
        if (index >= 0) {
          setVisibleCount(Math.max(20, index + 1))
          return
        }
      }
      setVisibleCount(20)
    }, [specialty, range, type, query])

    React.useEffect(() => {
      setShowAllChanges(false)
    }, [selectedPk])

    React.useEffect(() => {
      if (!selectedItem) {
        setDetailState({ pk: null, loading: false, data: null, error: null })
        return
      }
      const pk = selectedItem.pk
      const cached = detailCacheRef.current.get(pk)
      if (cached && cached.day === today) {
        setDetailState({ pk, loading: false, data: cached.data, error: null })
        return
      }
      let alive = true
      setDetailState({ pk, loading: true, data: null, error: null })
      Promise.resolve()
        .then(() => rpc('detail', { pk }))
        .then(result => {
          if (!alive) return
          if (result && result.ok) {
            detailCacheRef.current.set(pk, { day: today, data: result.value })
            setDetailState({ pk, loading: false, data: result.value, error: null })
          } else {
            const message = result && result.error ? result.error.message : 'request failed'
            setDetailState({ pk, loading: false, data: null, error: message })
          }
        })
        .catch(error => {
          if (!alive) return
          setDetailState({ pk, loading: false, data: null, error: error && error.message ? error.message : String(error) })
        })
      return () => { alive = false }
    }, [selectedItem && selectedItem.pk, today, detailTry])

    React.useEffect(() => {
      previewSeqRef.current += 1
      setPreviewState(null)
    }, [selectedPk, snapshot])

    React.useEffect(() => {
      if (highlightPk && highlightPk !== selectedPk) setHighlightPk(null)
    }, [highlightPk, selectedPk])

    React.useEffect(() => {
      if (!focusTick) return
      if (!selectedPk || highlightPk !== selectedPk) return
      if (!selectedItem || selectedItem.pk !== selectedPk) return
      const timer = window.setTimeout(() => {
        if (!compareRef.current || !compareRef.current.scrollIntoView) return
        const reduceMotion = typeof window !== 'undefined'
          && typeof window.matchMedia === 'function'
          && window.matchMedia('(prefers-reduced-motion: reduce)').matches
        compareRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
      }, 70)
      return () => window.clearTimeout(timer)
    }, [focusTick, selectedPk, highlightPk, selectedItem && selectedItem.pk])

    function refresh() {
      void runFlow('refresh')
    }

    function retrySnapshot() {
      void runFlow('initial')
    }

    function rescanKnowledge() {
      void runFlow('kb')
    }

    function rescanKnowledgeFull() {
      void runFlow('kb-full')
    }

    function selectRow(pk) {
      setSelectedPk(pk)
      setHighlightPk(null)
      setAdjustNotice(false)
      const layout = detailRef.current && detailRef.current.parentElement
      const stacked = layout
        ? layout.clientWidth <= STACKED_MAX_WIDTH
        : (typeof window !== 'undefined' && window.innerWidth <= STACKED_MAX_WIDTH)
      if (!stacked) return
      const reduceMotion = typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches
      window.setTimeout(() => {
        if (detailRef.current && detailRef.current.scrollIntoView) {
          detailRef.current.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
        }
      }, 30)
    }

    function retryDetail() {
      if (selectedPk) detailCacheRef.current.delete(selectedPk)
      setDetailTry(n => n + 1)
    }

    function loadPreview(docId) {
      const seq = ++previewSeqRef.current
      setPreviewState({ docId, loading: true, data: null, error: null })
      Promise.resolve()
        .then(() => rpc('kb-preview', { docId }))
        .then(result => {
          if (seq !== previewSeqRef.current) return
          if (result && result.ok) {
            setPreviewState({ docId, loading: false, data: result.value, error: null })
          } else {
            setPreviewState({ docId, loading: false, data: null, error: result && result.error ? result.error.message : 'request failed' })
          }
        })
        .catch(error => {
          if (seq !== previewSeqRef.current) return
          setPreviewState({ docId, loading: false, data: null, error: error && error.message ? error.message : String(error) })
        })
    }

    function closePreview() {
      previewSeqRef.current += 1
      setPreviewState(null)
    }

    function viewReminder(rem) {
      const target = items.find(it => it.pk === rem.officialPk)
      if (!target) return
      pendingFocusRef.current = null
      if (!filtered.some(it => it.pk === target.pk)) {
        pendingFocusRef.current = target.pk
        setSpecialty('all')
        setRange('all')
        setType('all')
        setQuery('')
        setAdjustNotice(true)
        const index = items.findIndex(it => it.pk === target.pk)
        setVisibleCount(v => Math.max(v, index + 1))
      } else {
        setAdjustNotice(false)
        const index = filtered.findIndex(it => it.pk === target.pk)
        if (index >= visibleCount) setVisibleCount(index + 1)
      }
      setSelectedPk(target.pk)
      setHighlightPk(target.pk)
      setFocusTick(n => n + 1)
    }

    const header = (
      <header className="su-head">
        <div className="su-head-main">
          <div className="su-kicker">{t('kicker')}</div>
          <h1 className="su-title">{t('pageTitle')}</h1>
          <p className="su-lead">{t('lead')}</p>
        </div>
        <div className="su-head-actions">
          <button type="button" className="su-btn" onClick={goBack}>← {t('back')}</button>
          <button type="button" className="su-btn su-btn-primary" onClick={refresh} disabled={loading}>
            {busy === 'refresh' ? t('refreshing') : '↻ ' + t('refresh')}
          </button>
        </div>
      </header>
    )

    const boundaryBlock = (
      <div className="su-boundary" role="note" aria-label={t('boundaryLabel')}>
        <span className="su-boundary-label">{t('boundaryLabel')}</span>
        <span>{t('boundaryText')}</span>
      </div>
    )

    const stageMessage = stageTextFor(t, busy, stage)
    const stageLine = stageMessage ? (
      <div className="su-stage" role="status" aria-live="polite">
        <span className="su-spinner su-spinner-sm" aria-hidden="true" />
        {stageMessage}
      </div>
    ) : null

    if (!snapshot) {
      return (
        <section className="su-page" data-plugin-panel="standard-updates" aria-busy={loading ? 'true' : 'false'}>
          <style>{CSS}</style>
          <div className="su-wrap">
            {header}
            {boundaryBlock}
            {loading ? <LoadingState title={stageMessage || t('loading')} hint={t('loadingHint')} /> : <ErrorState t={t} message={loadError} onRetry={retrySnapshot} />}
          </div>
        </section>
      )
    }

    const warnings = []
    if (snapshot.stale) {
      let staleReason = snapshot.staleReason
      if (!staleReason && Array.isArray(snapshot.warnings)) {
        const wildcard = snapshot.warnings.find(w => w && w.term === '*')
        if (wildcard && wildcard.message) staleReason = wildcard.message
      }
      warnings.push(t('stale', { time: fmtTime(snapshot.generatedAt) }) + (staleReason ? ' ' + t('staleReason', { reason: staleReason }) : ''))
    }
    const termWarnings = Array.isArray(snapshot.warnings) ? snapshot.warnings.filter(w => w && w.term && w.term !== '*') : []
    if (termWarnings.length > 0) {
      const terms = termWarnings.map(w => w && w.term ? w.term : t('refresh')).join('、')
      warnings.push(t('partial', { terms }))
    }
    const sourceWarnings = Array.isArray(snapshot.warnings)
      ? snapshot.warnings.filter(w => w && !w.term && (w.message || w.code))
      : []
    for (const warning of sourceWarnings) {
      const message = String(warning.message || warning.code)
      if (message && !warnings.includes(message)) warnings.push(message)
    }
    if (loadError) warnings.push(t('refreshFailed', { message: loadError }))

    const kb = snapshot.kb || null
    const kbByPk = kb && kb.byOfficialPk ? kb.byOfficialPk : {}
    const sourceSummary = (Array.isArray(snapshot.sources) ? snapshot.sources : [])
      .filter(source => source && typeof source === 'object')
      .map(source => `${sourceLabelFor(t, source.source || source.id)} ${Number(source.count) || 0}`)
      .join(' · ')

    // Only render the slice of its date group that fits the current page.
    const visibleGroups = []
    let remaining = visibleCount
    for (const g of groups) {
      if (remaining <= 0) break
      const take = g.items.slice(0, remaining)
      visibleGroups.push({ day: g.day, total: g.items.length, items: take })
      remaining -= take.length
    }
    const shownCount = Math.min(visibleCount, filtered.length)

    const specialtyChoices = [
      ['all', t('filterAll')],
      ['electrical', t('specialtyElectrical')],
      ['civil', t('specialtyCivil')],
      ['general', t('specialtyGeneral')],
    ]
    const rangeChoices = [['30', t('range30')], ['90', t('range90')], ['365', t('range365')], ['all', t('rangeAll')]]
    const typeChoices = [['all', t('filterAll')], ['new', t('typeNew')], ['revised', t('typeRevised')], ['abolished', t('typeAbolished')]]

    const detailForPanel = selectedItem
      ? (detailState && detailState.pk === selectedItem.pk ? detailState : { pk: selectedItem.pk, loading: true, data: null, error: null })
      : null

    return (
      <section className="su-page" data-plugin-panel="standard-updates" aria-busy={loading ? 'true' : 'false'}>
        <style>{CSS}</style>
        <div className="su-wrap">
          {header}
          {stageLine}

          <div className="su-meta">
            <span>{t('collectedAt', { time: fmtTime(snapshot.generatedAt) })}</span>
            <span>·</span>
            {sourceSummary ? <span>{t('sourceSummary', { summary: sourceSummary })}</span> : <span>{t('sourceLabel')}</span>}
            {sourceSummary ? <span>·</span> : null}
            <span>{t('classificationNote')}</span>
          </div>

          {boundaryBlock}

          {warnings.map((w, i) => <div className="su-warning" role="status" key={i}>{w}</div>)}

          <KbReminderSection
            t={t}
            kb={kb}
            busy={busy}
            kbScanError={kbScanError}
            onRescan={rescanKnowledge}
            onFullRescan={rescanKnowledgeFull}
            onViewReminder={viewReminder}
          />

          {adjustNotice ? <div className="su-boundary" role="status">{t('kbFocusAdjusted')}</div> : null}

          <div className="su-stats" role="group" aria-label={t('statsAria')}>
            <StatCard kind="total" value={stats.total} label={t('statTotal')} />
            <StatCard kind="new" value={stats.new} label={t('statNew')} />
            <StatCard kind="revised" value={stats.revised} label={t('statRevised')} />
            <StatCard kind="abolished" value={stats.abolished} label={t('statAbolished')} />
          </div>
          <p className="su-stats-note">{t('statsNote')}</p>

          <div className="su-filters" role="group" aria-label={t('filtersAria')}>
            <div className="su-filter-row">
              <span className="su-filter-name">{t('filterSpecialty')}</span>
              <div className="su-chips" role="group" aria-label={t('filterSpecialty')}>
                {specialtyChoices.map(([value, label]) => (
                  <Choice key={value} active={specialty === value} onClick={() => { setSpecialty(value); setAdjustNotice(false) }}>{label}</Choice>
                ))}
              </div>
            </div>
            <div className="su-filter-row">
              <span className="su-filter-name">{t('filterRange')}</span>
              <div className="su-chips" role="group" aria-label={t('filterRange')}>
                {rangeChoices.map(([value, label]) => (
                  <Choice key={value} active={range === value} onClick={() => { setRange(value); setAdjustNotice(false) }}>{label}</Choice>
                ))}
              </div>
              <span className="su-filter-hint">{t('rangeBasis')}</span>
            </div>
            <div className="su-filter-row">
              <span className="su-filter-name">{t('filterType')}</span>
              <div className="su-chips" role="group" aria-label={t('filterType')}>
                {typeChoices.map(([value, label]) => (
                  <Choice key={value} active={type === value} onClick={() => { setType(value); setAdjustNotice(false) }}>{label}</Choice>
                ))}
              </div>
              <input
                type="search"
                className="su-search"
                value={query}
                onChange={event => { setQuery(event.target.value); setAdjustNotice(false) }}
                placeholder={t('searchPlaceholder')}
                aria-label={t('searchAria')}
              />
            </div>
          </div>

          <div className="su-results-line" role="status" aria-live="polite">
            <span>{t('resultCount', { n: filtered.length })}</span>
            {filtered.length > 0 ? <span>{t('visibleCount', { shown: shownCount, total: filtered.length })}</span> : null}
            {query ? <button type="button" className="su-link" style={{ border: 0, padding: 0, background: 'transparent', cursor: 'pointer', font: 'inherit', fontSize: 'inherit' }} onClick={() => { setQuery(''); setAdjustNotice(false) }}>{t('clearSearch')}</button> : null}
          </div>

          <div className="su-layout">
            <div className="su-listcol">
              {filtered.length === 0 ? (
                <div className="su-empty" role="status">
                  <strong>{t('emptyTitle')}</strong>
                  <p>{t('emptyHint')}</p>
                </div>
              ) : visibleGroups.map(group => (
                <section className="su-day" key={group.day || 'unknown'} aria-label={group.day || t('dateUnknown')}>
                  <div className="su-day-head">
                    <h2 className="su-day-label">{group.day || t('dateUnknown')}</h2>
                    {group.day ? <span className="su-day-weekday">{weekdayOf(group.day)}</span> : null}
                    <span className="su-day-count">{t('groupCount', { n: group.total })}</span>
                    <span className="su-day-rule" aria-hidden="true" />
                  </div>
                  <ul className="su-items">
                    {group.items.map(it => (
                      <li key={it.pk}>
                        <button type="button" className="su-item" aria-pressed={selectedPk === it.pk ? 'true' : 'false'} onClick={() => selectRow(it.pk)}>
                          <span className="su-item-top">
                            <span className="su-code">{it.code}</span>
                            <ChangeTypeBadge type={it.changeType} t={t} />
                            <span className="su-badge su-badge-src">{sourceLabelFor(t, it.source)}</span>
                            {(it.disciplines || []).map(id => <span key={id} className="su-badge su-badge-disc">{disciplineLabel(t, id)}</span>)}
                            {hasVerifiedContent(it.verified) && it.changeType === 'revised' ? <span className="su-badge su-badge-verified">{t('verifiedBadge')}</span> : null}
                            {kbByPk[it.pk] && kbByPk[it.pk].oldDocs && kbByPk[it.pk].oldDocs.length > 0 ? <span className="su-badge su-badge-kb">{t('kbBadgeOld')}</span> : null}
                          </span>
                          <span className="su-item-title">{it.title}</span>
                          <span className="su-item-meta">
                            {it.changeType === 'abolished'
                              ? <span>{t('metaRepealed')} {fmtDay(it.repealedAt) || fmtDay(it.eventDate) || '—'}</span>
                              : <span>{t('metaFiled')} {fmtDay(it.filedAt) || '—'}</span>}
                            <span>{t('metaIssued')} {fmtDay(it.issuedAt) || '—'}</span>
                            <span>{t('metaEffective')} {fmtDay(it.effectiveAt) || '—'}</span>
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              {filtered.length > shownCount ? (
                <div className="su-load-more">
                  <button type="button" className="su-btn" onClick={() => setVisibleCount(n => n + 20)}>
                    {t('loadMore', { n: filtered.length - shownCount })}
                  </button>
                </div>
              ) : null}
            </div>

            <div className="su-detailcol" ref={detailRef}>
              <DetailPanel
                item={selectedItem}
                t={t}
                detailState={detailForPanel}
                onRetryDetail={retryDetail}
                showAllChanges={showAllChanges}
                onToggleChanges={() => setShowAllChanges(v => !v)}
                kb={kb}
                preview={previewState}
                onPreviewDoc={loadPreview}
                onClosePreview={closePreview}
                compareRef={compareRef}
                highlightCompare={!!selectedItem && highlightPk === selectedItem.pk}
              />
            </div>
          </div>

          <p className="su-footnote">{t('footnote')}</p>
        </div>
      </section>
    )
  }

  window.__ModuleLoader__.load({
    id: PACKAGE,
    factory(require) {
      React = require('react')
      h = React.createElement

      return {
        inject: ['slots', 'locale', 'layout', 'connection'],
        apply(ctx) {
          ctx.effect(
            () => ctx.locale.register(NS, { zh: zh, en: en }),
            'standard-updates: dictionaries',
          )
          const t = ctx.locale.bind(NS)

          ctx.slots.inject('main', () => ctx.slots.register({
            name: 'main',
            key: PANEL_ID,
            locale: NS,
            inject: () => ({
              rpc: (endpoint, payload, signal) => ctx.connection.rpc.call(RPC_CHANNEL, endpoint, payload, signal),
              goBack: () => ctx.layout.selectPanel(null),
            }),
          }, Page))

          ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
            name: 'sidebar.panellist',
            id: PANEL_ID,
            order: 20,
            locale: NS,
            label: () => t('panelTitle'),
          }, SidebarIcon))

          // Only leave the panel when this plugin's own panel is the active one.
          // Selecting null always returns to the Conversation and never touches
          // another plugin's selected page.
          ctx.effect(() => () => {
            try {
              const info = ctx.layout && ctx.layout.panelInfo ? ctx.layout.panelInfo.getSnapshot() : null
              if (info && info.activePanelId === PANEL_ID) ctx.layout.selectPanel(null)
            } catch {
              // Layout may already be disposing together with the plugin.
            }
          }, 'standard-updates: leave own panel on disposal')
        },
      }
    },
  })
})()
