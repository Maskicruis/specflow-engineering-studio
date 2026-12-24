# API 契约（v1）

> 平台名：**specflow-design-assistant**；所有响应统一包裹 `{ ok, apiVersion:'v1', data }`。
> Schema 文件位于 `schemas/`，可通过 `GET /schemas/<file>` 直接读取（供外部系统校验）。

## 能力发现

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/capabilities` | 能力、检索模式、schema 与接口清单 |
| GET | `/api/v1/health` | 服务/索引/LLM/向量/会话状态 |

## 文档数据库 · 规范更新

`GET /database/standards-updates` 返回文档数据库内嵌的规范更新页面，能力标识为 `standards-updates`。业务接口统一走 `POST /api/v1/standards-updates/:endpoint`（JSON 请求体），返回插件包封 `{ ok: true, value }` 或 `{ ok: false, error: { code, message, details } }`，不使用本服务的 `apiVersion/data` 包封：

| endpoint | 请求体 | 说明 |
| --- | --- | --- |
| `snapshot` | `{ refresh?: boolean }` | 聚合国家标准公告、工程建设国标公告、行业标准三个公开来源，并与当前知识库台账匹配 |
| `detail` | `{ pk }` | 返回官方著录详情、已核验的新版前言摘要或“待核实”信息 |
| `kb-scan` | `{ full?: boolean }` | 只读扫描本机知识库并写入台账；默认增量，`full` 重读全部规范 Markdown 计算 hash，不调用模型 |
| `kb-match` | `{}` | 仅用内存中的快照与当前台账重算匹配，不触网 |
| `kb-preview` | `{ docId }` | 读取本机旧版 Markdown 前 4,000 字，供详情预览 |

插件数据目录为 `$KB_DATA_DIR/standard-updates`（桌面版位于应用数据目录），包括 `kb-ledger.json`（元数据、标准号、SHA-256 与扫描摘要）和 `gb-notice-cache.json`（国标公告详情缓存）。接口只读访问本服务自身 `/api/v1/documents`、`/api/v1/groups`、`/api/v1/documents/:id/markdown`，不修改文档库。公开标准查询需要外网；本机扫描不调用模型。匹配结果仅作查新提示，具体说明和边界见 [规范更新](STANDARDS_UPDATES_CN.md)。

## 电气计算助手

`GET /tools/electrical` 返回[电气计算助手](ELECTRICAL_CN.md)的 HTML 页面，能力标识为 `electrical`。计算、气象与系数查询、表格和工程文件读写均在页面本地完成，无需提交工程数据。`.hnlt` 读取器只解析参数标记后的 JSON，不执行原文件脚本。

## 建设场地参数速查

`GET /tools/site-parameters` 返回[建设场地参数速查](SITE_PARAMETERS_CN.md)的 HTML 页面，能力标识为 `site-parameters`。查询、场地类别判别、结论生成、打印和工程 JSON 保存均在页面本地完成，不把项目位置或工程名称发送到服务器；页面引用数据已内嵌于单个 HTML 文件。

## 基础工程量与总图指标

工作台页面 `/tools/foundation-quantities` 和 `/tools/site-indicators` 返回 HTML。接口清单由 `GET /api/v1/capabilities` 提供。

| 方法 | 路径 | 成功响应中的 data |
| --- | --- | --- |
| GET | `/api/v1/foundations` | `version`、基础 `types`、可用标记 `available` 和预留参数范围 `scope`、`example`、`newGroup` |
| POST | `/api/v1/foundations/calculate` | 规范化的 `project` 与 `result`，含单座和总量、配筋、基准对比、公式及提示 |
| POST | `/api/v1/foundations/report` | `csv` 为重新计算的 CSV 文本，页面下载时添加 UTF-8 BOM |

POST 使用 `Content-Type: application/json`，请求体为 `{ project, followTop? }`。可直接把 GET 响应中的 `data.example` 用作 `project`，也可使用[含柱示例](../packages/civil-quantity-calculator/examples/spread-footing-with-column.json)。`followTop` 为 true 时按基础顶面更新已启用的柱底埋深。引擎只接收数据，不接收文件路径。请求体限制 2 MiB，最多 10 级台阶和 500 组基础钢筋。工程校验失败或类型尚未开放时返回 422，`error.field` 可用于定位问题。并发超限返回 429，引擎无法运行时返回 503。

总图计算在页面本地调用 `SiteIndicators.calculate(project)`，支持[总量录入 v2](examples/site-totals.json)和[单体汇总 v1](examples/site-indicators.json)。结果含 `project`、`values`、`rows` 和 `parts`。总量模式的 `parts` 为空，建筑系数按地上构筑物面积除以红线面积计算。总图指标及土建结构工程量各自的 PDF 和图纸适配器约定见[开发接口](CIVIL_TOOLS_CN.md#开发接口)。

## 检索与问答

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/search?q=&topK=&doc=` | 查询规划 + 检索，返回 `queryPlan` 与带定位链接的命中 |
| POST | `/api/v1/ask` | 问答：`{question, scenario, retrievalMode, conversationId?, history?, topK?, docIds?, groupId?}` |
| POST | `/api/v1/ask/stream` | SSE 流式问答：`phase`、`citations`、可选 `reasoning`、`delta*` → `done` → `saved` |

流式响应为 `text/event-stream`，每帧 `data` 是 `{type,...}` JSON。`delta.text` 是新增正文，`reasoning.text` 是独立思考增量；收到 `citations` 后使用与非流式问答相同的定位结构渲染引用。`done` 包含模式、模型、usage、可选长度限制 warning；`saved.conversationId` 表示完整回答已保存。`error` 带错误消息 / code，不应把此前增量当作完整答案。关闭连接会中止上游请求；支持中文 UTF-8 跨块、心跳和异常断线检测。响应禁用代理缓存 / 缓冲。非流式 `/ask` 接口保持兼容。

## Word 格式标准化

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/word-format/status` | Word / VBA 项目访问 / 模型配置检测 |
| POST | `/api/v1/word-format/files` | DOCX / DOC 原始二进制，URL 编码 `X-File-Name`，最多 50 MB |
| GET / POST | `/api/v1/word-format/jobs` | 列表 / 创建任务 |
| GET | `/api/v1/word-format/jobs/:id` | 状态、审查摘要和建议计划 |
| GET | `/api/v1/word-format/jobs/:id/events` | SSE：`snapshot`、`progress`、模型 `delta` |
| POST | `/api/v1/word-format/jobs/:id/apply` | 审核后应用建议并执行 VBA |
| POST | `/api/v1/word-format/jobs/:id/cancel` | 取消处理 |
| GET | `/api/v1/word-format/jobs/:id/output` | 完成后下载无宏 DOCX |
| GET | `/api/v1/word-format/jobs/:id/report` | JSON 处理报告 |

上传返回 `data.id=wf_...`，创建请求参见 `schemas/word-format-request.schema.json`：

```json
{"fileId":"wf_<uuid>","mode":"vba-llm","confirmVba":true,"confirmLlm":true,"instructions":"检查标题结构，不改工程数值"}
```

返回 `202` 和 `wj_...` 任务。`vba` 模式直接排版；`vba-llm` 模式提取文档后流式生成受限计划，进入 `awaiting-review`。应用请求示例：

```json
{"confirmApply":true,"confirmTextEdits":false,"changes":[{"index":2,"role":"heading1","applyText":false}]}
```

仅允许计划中的段落，role 为 `keep/body/heading1..4`。文字建议不默认采用；设置 `applyText=true` 时还必须有 `confirmTextEdits=true`。完成状态提供 `outputUrl/reportUrl`。不得传任意文件路径、宏名或模型生成代码。原文件不覆盖；文档内容不构成执行授权。

可在创建请求中增加 `layout`：

```json
{"layout":{"cover":{"mode":"standard","preset":"engineering","project":"新能源项目","title":"初步设计说明书","company":"用户指定单位","date":"2026 年 10 月"},"toc":{"mode":"rebuild","levels":3},"imageCells":true}}
```

省略时保留封面和目录，启用图片单元格。`cover.mode=standard` 或 `toc.mode=rebuild` 时，即使 `mode=vba` 也会先检查结构，返回 `awaiting-review` 与 `frontMatter` 范围 / 预览 / 警告，**不会立即排版**。确认后向 `/apply` 提交 `{"confirmApply":true,"confirmLayout":true,"changes":[]}`；LLM 模式同时保留通常的结构建议审核。目录范围不明确时拒绝重建。`layoutReport` 记录封面 / 目录处理及图片单元格数量，详细报告 `schemaVersion=2`；输出为含原生 TOC 域、不含 VBA 的 DOCX。

检索前会返回 `queryPlan`：其中 `expandedTerms` 是补充的规范术语；`needsClarification=true` 时，调用方应先向用户询问 `clarification.questions`，再把原问题与回答合并后重新检索。例如“综合楼”会扩展为“民用建筑群、民用建筑、公共建筑”等术语，但在确定防火间距或火灾危险性分类前仍需用途、高度、生产储存内容和相邻建筑条件。

`/api/v1/ask` 响应（节选）：

```json
{
  "ok": true, "apiVersion": "v1",
  "data": {
    "mode": "llm",
    "retrievalMode": "auto",
    "grounding": "knowledge",
    "answer": "消防车道净宽度不应小于 4.0m……[1]",
    "scenario": "design",
    "conversationId": "c_9f0c…",
    "retrieval": { "mode": "hybrid", "embeddingModel": "bge-m3", "vectors": 2272, "fused": true },
    "citations": [
      { "n": 1, "docId": "doc_…", "title": "电化学储能电站设计标准", "page": 40,
        "itemId": "p0040-i000123", "type": "text", "ref": "12.2.7",
        "snippet": "…消防车道…净宽度…", "score": 0.031,
        "matched": ["bm25", "vector"],
        "bbox": [110, 555, 318, 570],
        "bboxNormalized": [0.185, 0.32, 0.535, 0.34],
        "sourceUrl": "/open/citation?doc=doc_…&page=40&item=…",
        "rawSourceUrl": "/api/v1/documents/doc_…/source#page=40",
        "locate": { "docId": "doc_…", "page": 40, "itemId": "p0040-i000123", "bbox": [110, 555, 318, 570], "bboxNormalized": [0.185, 0.32, 0.535, 0.34] } }
    ]
  }
}
```

知识来源模式：

- `auto`：先检索资料；有资料时做 RAG，资料不足时仍可使用模型通用知识；
- `knowledge`：严格只依据资料库，无命中时不让模型用常识补齐；
- `general`：不检索资料库，按通用大模型对话；
- `history`：可传最近的 `{role:"user"|"assistant", content:"..."}` 数组，服务端会限长并带入当前轮。
- `conversationId`：继续已有会话；未显式传 `history` 时，服务端会自动恢复该会话最近的多轮上下文；
- `groupId`：只检索指定文档分组。传空字符串表示“未分组”；指定空分组会返回无命中，不会退化成全库搜索；
- `docIds`：只检索指定文档；与 `groupId` 同时出现时以 `docIds` 为准。
- `mode=clarification`：问题包含无法直接映射为规范分类的表达，当前轮只返回追问，不调用模型给出工程结论；会话下一轮会结合历史问题和补充信息重新规划检索。

## 图片输入与多模态问答

先将图片以原始二进制上传至 `POST /api/v1/chat/images`，文件名通过 URL 编码后的 `X-File-Name` 请求头传入。响应仍使用 v1 信封，`data` 包含 `{id, name, mime, size, width, height, previewUrl}`。`GET /api/v1/chat/images/:id` 返回原图片，`DELETE /api/v1/chat/images/:id` 删除尚未使用的附件；已被会话引用时返回 `409 IMAGE_IN_USE`。

随后调用文字与图片共用的问答接口：

```json
{
  "question": "请核对这张道路设计图。",
  "images": ["img_00000000-0000-0000-0000-000000000000"],
  "retrievalMode": "auto",
  "groupId": "grp_example",
  "conversationId": "c_example"
}
```

`images` 可使用 ID 字符串或 `{id}`。不传文字时，系统默认提问“请分析这些图片中的内容”。原始图片不会放入问答 JSON，避免扩大请求和会话记录。图片保存在本机 `data/chat-images/`，会话只存引用；继续会话时会自动将此前图片重新带给图像模型。删除会话会清理不再被其他会话引用的图片。

- 支持 PNG、JPEG、GIF、WebP；以实际文件内容判断类型，不接受 SVG 或任意远程图片地址。
- 单张最多 8 MB、每条消息最多 8 张、总大小最多 24 MB、宽或高最多 8192 像素；完整模型请求（含历史图片）优先保留最近图片，并按同样总量限制裁剪较早图片。
- `general` 直接进行图像与文字对话；`auto` / `knowledge` 先提取可读内容和主题，再检索指定文档或分组，最后结合原图与规范回答。识别摘要不视为规范依据，引用仍只指向实际文档。
- 图像模型与文本模型共用接口地址和密钥。官方 DeepSeek 接口默认选择 `deepseek-flash` 处理包含图片的消息，可用 `llm.visionModel` 覆盖；其他兼容接口默认使用 `llm.model`。
- 图像识别需配置支持图片的 LLM；配置缺失、识别失败或模型拒绝图片时返回明确错误，不会保存成成功会话。
- `/api/v1/ask/stream` 使用相同图片引用格式；`GET /api/v1/llm` 返回实际图像模型，能力清单包括图片限制与请求/附件 schema。

图像协议依据 [DeepSeek 图像理解文档](https://api-docs.deepseek.com/guides/vision/)。

## 最近对话接口

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/conversations?summary=1&limit=40` | 最近对话摘要，适合侧边栏列表 |
| GET | `/api/v1/conversations/:id` | 完整多轮内容、引用与检索范围 |
| DELETE | `/api/v1/conversations/:id` | 删除对话记录，不影响文档 |

## 文档分组

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/groups` | 分组、文档数量与未分组数量 |
| POST | `/api/v1/groups` | 创建分组：`{name}` |
| PATCH | `/api/v1/groups/:id` | 重命名分组：`{name}` |
| DELETE | `/api/v1/groups/:id` | 删除分组；文档回到“未分组”，不删除文件 |
| PATCH | `/api/v1/documents/:id` | 文档归组：`{groupId}`；空字符串表示未分组 |
| GET | `/api/v1/documents?group=<id>` | 只列出指定分组文档 |

## 工程助手

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/workspace` | 返回目录模板与工程项目摘要 |
| PATCH | `/api/v1/workspace` | 更新目录模板：`{defaultFolders: string[]}` |
| POST | `/api/v1/projects` | 创建工程及目录：`{name, baseDirectory, folders?}` |
| GET | `/api/v1/projects/:id` | 项目详情、目录、检查项和完成率 |
| POST | `/api/v1/projects/:id/folders/sync` | 把当前目录模板补充到已有项目 |
| POST | `/api/v1/projects/:id/checklist` | 增加检查项：`{category?, label, required?}` |
| PATCH | `/api/v1/projects/:id/checklist/:itemId` | 更新检查项：`{status:"missing"|"ready"|"na", note?}` |

工程接口可被 Agent 或调度器独立调用。所有目录名会去重并拒绝路径穿越；项目检查进度只统计未标记为“不适用”的项目。

## 规范网站动态监测

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/v1/spec-monitors` | 列出监测任务、状态、下次检查、规范链接与最近变化 |
| POST | `/api/v1/spec-monitors` | 新建并可立即检查：`{name, url, intervalMinutes, keywords?, enabled?, checkNow?}` |
| PATCH | `/api/v1/spec-monitors/:id` | 修改名称、网址、周期、关键词或启停状态 |
| DELETE | `/api/v1/spec-monitors/:id` | 删除任务及其本地检查历史 |
| POST | `/api/v1/spec-monitors/:id/check` | 立即检查一个任务 |
| POST | `/api/v1/spec-monitors/check-all` | 立即检查所有启用任务（最多 3 个并发） |

计划任务只在新能源设计助手服务运行时执行；服务启动后会补查已经到期的任务。周期范围为 30 分钟至 30 天。抓取器只允许公开 HTTP/HTTPS 地址，解析 DNS 后拒绝环回、链路本地和私网目标，并在每次重定向后重新校验；单次响应限制 5 MB、超时 20 秒。页面有规范链接时以排序后的链接集合生成稳定指纹，没有链接时按正文（非文本响应按原始字节）生成指纹。

## 与设计流程 / 其它系统联动（预留）

1. **定位跳转**：`citations[].sourceUrl` 是本机 HTTP 唤醒链接；从 Harness 点击后会激活已运行的新能源设计助手，并按 `locate`（docId + page + itemId + bbox + bboxNormalized）打开、高亮原文。`rawSourceUrl` 用于只读取原 PDF；
2. **结构化条目**：`POST /api/v1/export/items` `{docId, itemIds?}` → `item-cards`（含 `ref` 条文号、文本/表格 HTML、`locate`），可直接喂给设计流程做参数核查或生成「规范条目卡片」；
3. **会话回溯**：`GET /api/v1/conversations` / `/{id}`，回答与引用可审计；
4. **能力发现**：外部系统启动时读 `/api/v1/capabilities` 决定是否启用问答/导出。

## 配置（PATCH /api/v1/settings）

```json
{
  "library": "E:\\…\\资料库",
  "mineru": "C:\\…\\mineru.exe",
  "parser": { "backend": "pipeline", "method": "auto", "language": "ch" },
  "llm": { "baseUrl": "https://api.deepseek.com/v1", "model": "deepseek-flash", "apiKey": "sk-…", "visionModel": "", "embeddingModel": "" }
}
```

- 配置 `embeddingModel` 后，检索自动升级为 **BM25 + 向量混合（RRF 融合）**，向量缓存在 `data/embeddings/`；
- 未配置 `llm` 时 `mode=retrieval`（返回原文片段与引用），平台仍可核查；
- 本地模型：`baseUrl` 用 `http://127.0.0.1:11434/v1`（Ollama）即可离线。
