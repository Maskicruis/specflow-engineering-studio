# 新能源设计助手

面向工程规范与技术资料的本地桌面工作台。它把 **独立 LLM 问答、MinerU 文档解析、工程资料数据库、原文定位与高亮核查** 放在一个 Windows 客户端中，同时通过专用工具插件连接外部 DeepSeek Harness Studio。

[![Latest Release](https://img.shields.io/github/v/release/Maskicruis/specflow-engineering-studio?label=Release)](https://github.com/Maskicruis/specflow-engineering-studio/releases/latest)
[![Windows](https://img.shields.io/badge/Windows-10%20%2F%2011-3276d2)](https://github.com/Maskicruis/specflow-engineering-studio/releases/latest)
[![Tests](https://img.shields.io/badge/tests-148%20passed-38b27a)](#开发与验证)

> 独立工程版使用单独的产品名、应用标识、数据目录和 Release，不会覆盖早期知识库项目。

![新能源设计助手工具工作台](docs/assets/tools-v0.16.0.png)

[查看浅色主题](docs/assets/tools-light-v0.16.0.png)

## 主要能力

- **电气计算助手**。用 `Ctrl+Alt+D` 在独立窗口进行风机箱变间电缆选型、高压电缆选型和无功补偿计算。支持工况校核、线路分组、环境与系数查询、Excel 导入导出、`.hnlt` 工程读写和 A4 报告。首次高压选型请先添加或导入已核实的电缆参数。详见[电气计算助手使用指南](docs/ELECTRICAL_CN.md)。
- **建设场地参数速查**。用 `Ctrl+Alt+G` 打开独立窗口，按乡镇 / 街道查询 GB 18306-2015（含 2026 年第 1 号修改单）表列的Ⅱ类场地基本地震动峰值加速度、特征周期、抗震设防烈度、设计地震分组，以及 GB 50009-2012 附录E.5 的基本风压、基本雪压。内置按覆盖层厚度与等效剪切波速的场地类别判别、特征周期调整、条文依据页签、报告用结论和 A4 打印；已收录 28,915 个乡镇 / 街道、667 个气象台站。详见[建设场地参数速查使用指南](docs/SITE_PARAMETERS_CN.md)。
- **招投标分析**。用 `Ctrl+Alt+B` 启动本机的 **BidAnalyzer 招投标分析小工具 v0.5.0**：招标文件解析生成 Word 报告和 Excel 两张表，投标文件审查生成 Word 报告和 Excel 问题清单，支持发送前脱敏与 DeepSeek API。BidAnalyzer 是外部桌面程序，可在设置中选择其外层 `BidAnalyzer.exe`；详见[招投标分析使用说明](docs/BID_ANALYZER_CN.md)。
- **土建结构工程量**。用 `Ctrl+Alt+F` 打开矩形台阶式扩展基础，设置 1～10 级台阶、柱、垫层和配筋。可核算土方、C30、C20、钢筋体积与重量，核对平剖面、钢筋分组和基准差值。基础类型目录另有九类预留项，总图估算预留了按专业复核图纸对象的接口。独立版和工作台共用[工程量统计子项目](packages/civil-quantity-calculator)。
- **总图与道路 · 技术经济指标统计**。用 `Ctrl+Alt+E` 按多功能计算器 1.1.5 的口径直接录入红线面积、总建筑面积等数据，也可切换至单体汇总，粘贴 Excel 表格。建筑系数仅按地上构筑物面积除以红线面积计算。实时核对用地平衡、容积率、建筑密度、绿地率、建筑系数及投资强度。可保存工程、导出 CSV。详见[操作与口径](docs/CIVIL_TOOLS_CN.md)及[示例工程](docs/examples/site-totals.json)。

- **工程助手 / 设计助手**：设置项目名称和保存位置后，自动建立 `00工作区间`、`01初步设计`、`02施工图设计`、`03提资资料`、`04收资资料`、`05规程规范`；目录模板可在设置中增删并同步到现有项目。
- **全过程资料完整性清单**：按项目依据、基础资料、收资与接口、初步设计、施工图准备分阶段跟踪；每项支持“待收集 / 已具备 / 不适用”、备注和完成率，内置洪水位、技术经济指标等关键提醒，也可追加自定义项目。
- **规范网站动态监测**：在文档数据库中登记规范发布页，按 6 小时、12 小时、每天或每周自动检查；保存页面基线、规范链接与变化记录，显示新增/移除项，并拒绝本机或局域网地址。
- **文档数据库 · 规范更新**：在文档数据库的“规范更新”页签中，聚合国家标准公告、工程建设国标公告和行业标准中的新能源相关新增、修订、废止信息，并按标准号只读匹配本机知识库，提示旧版更新；支持增量/全量重扫。台账仅保存元数据、标准号与 SHA-256，不调用模型。详见[规范更新使用说明](docs/STANDARDS_UPDATES_CN.md)。
- **道路排水坡度网络设计**：画布只表达拓扑，不把网格当作实际距离；每条坡段只连接两个相邻节点并显示一个方向箭头，动画不会跨越中间节点。支持连续插点、双击延伸、框选移动、逐段反向，以及一键把节点设为分水高点或汇水低点。计算完全使用用户填写的实际距离、方向、设计坡度、已知标高与规范上下限。
- **可扩展工具库**：主工作台只负责按专业检索、分类和启动工具；内置工具在独立桌面窗口运行，重复打开会聚焦现有窗口，外部程序仍由安全工具注册表启动。`Ctrl+Alt+C` 调用多功能计算器，`Ctrl+Alt+G` 打开建设场地参数速查，`Ctrl+Alt+R` 打开独立的坡度设计窗口。
- **Word 格式标准化**：`Ctrl+Alt+W` 打开独立工具，四步向导、自动环境检查。支持预设工程封面、封面 / 目录识别范围审核、原生可更新目录与单倍行距图片单元格。默认不调用模型；可选 LLM 流式结构审查。输出无宏 DOCX 副本和处理报告，文字建议另行确认并保留修订，不覆盖原文件。需要本机 Microsoft Word 与 VBA 项目访问许可，见 [使用说明](docs/WORD_FORMAT_CN.md)。
- **实时流式问答**：模型增量通过 SSE 逐块转发，前端实时更新正文、思考过程和引用；支持停止生成、超时及断线提示，不把未完成回答保存为完整对话。
- **DeepSeek 余额**：桌面标题栏读取当前用户 DeepSeek Harness 的凭据并查询官方余额接口；密钥不会返回界面、日志或写入仓库。
- **Harness 一键审查 Skill**：安装连接组件后，直接输入 `/specflow-design-review <设计文件路径>`，自动完成规范分组选择、分主题检索、合规矩阵、引用和非破坏式修订建议，无需重复编写长提示词。
- **外部 Harness 连接**：不再启动第二套 DSH 服务，也不再占用 Harness 端口；一键安装四个知识工具。Harness 回答中的“打开新能源设计助手原文”链接会唤醒已经运行的新能源设计助手，并直接定位、高亮对应页。
- **语义查询规划与追问**：在检索前把工程口语扩展为规范术语，例如把“综合楼”关联到“民用建筑群、民用建筑、公共建筑”等表达；当用途、高度、生产储存内容或相邻建筑信息不足时，先要求补充条件，再给出防火间距或危险性分类结论。
- **自动服务发现**：新能源设计助手启动时向当前用户的 DSH 目录写入本机回环地址，Harness 工具可自动适配自定义端口或端口回退。
- **独立模型运行**：无需打开 Harness。直接配置任意 OpenAI 兼容的 DeepSeek、Ollama、vLLM 或其他模型，即可使用智能问答、仅资料库和通用对话。
- **截图与图片问答**：在输入框按 `Ctrl+V` 粘贴截图，或拖入 / 点击“＋”添加图片；支持缩略图、移除、原图预览、多图发送及最近对话追问。含图片的 DeepSeek 官方请求自动使用图像模型，也可在设置中指定其他兼容模型；智能问答先从图片提取主题，再按选定分组检索规范。
- **完整工程助手**：像通用大模型客户端一样连续对话；可选“智能问答”“仅资料库”“通用对话”，资料不足时不再让整套系统失去通用问答能力。
- **轻量对话界面**：无边框回复正文、柔和用户气泡，支持标题、列表、引用块、表格和代码块；行内引文及文后链接保留，原文片段默认折叠。新增回复入场、等待圆点与生成状态动画，支持复制回复和代码；向上阅读时暂停自动跟随，可一键回到最新，动画尊重系统减少动态效果设置。
- **Codex 式对话工作区**：左侧顶部可直接新建独立对话，最近记录使用单行、全高列表；点击即可恢复完整多轮内容、引用和检索范围，也可继续追问。
- **文档数据库**：集中管理 PDF、解析队列、状态、页数、图片和内容规模；通过明确的应用内对话框新建、重命名和删除文件分组，并支持逐文档归组。
- **分组问答**：问答范围可选择全部文档、指定分组、未分组或单个文档；空分组不会意外回退到全库检索。
- **MinerU 精准解析**：按真实阅读顺序输出 Markdown/结构化内容，保留表格、图片、页码和页内坐标。
- **引用与原文核查**：引用编号在相关句子后直接显示为超链接，回答末尾另列“文档名 + 页码 + 条文号 + 打开原文”链接；新能源设计助手与 Harness 中的链接都可回到桌面阅读器并高亮。
- **完整 PDF 阅读器**：自动适合页面，禁用陈旧 PDF 缓存；连续点击引用时隔离加载任务，显示明确加载状态，并可在失败后原位重试。
- **混合检索**：默认本地 BM25；配置向量模型后自动使用 BM25 + 向量 RRF 融合。
- **标准接口**：提供版本化 API、能力发现、Schema、SSE 流式问答和结构化条目导出。
- **客户端更新**：在“设置 → 软件更新”检查、下载并安装 GitHub Release；安装包必须通过 SHA-256 校验。
- **分类设置中心**：解析、独立模型、Harness 连接和软件更新分为四个独立页面。

![电气计算助手](docs/assets/electrical-v0.14.0.png)

![电气计算助手](docs/assets/electrical-v0.15.0.png)

![总图技术经济指标](docs/assets/totals-v0.13.0.png)

![土建结构基础类型目录](docs/assets/directory-v0.13.0.png)

![文档数据库](docs/assets/document-database-v0.3.png)

![软件更新设置](docs/assets/software-update-v0.3.png)

![PDF 原文定位与高亮](docs/assets/source-review-v0.4.png)

![Word 标准化四步向导](docs/assets/word-format-guide-v0.10.1.png)

## 下载与安装

进入 [最新 Release](https://github.com/Maskicruis/specflow-engineering-studio/releases/latest)：

- 推荐：`SpecFlow-Engineering-Studio-Setup-<版本>-x64.exe`，可选择安装位置，会创建桌面和开始菜单快捷方式；
- 免安装：`SpecFlow-Engineering-Studio-Portable-<版本>-x64.exe`，直接运行；
- 完整性校验：`SHA256SUMS.txt`。

安装版和便携版均包含 Node.js 运行时和基础计算引擎。基础和总图工具可以离线使用，无需另装 Python、配置模型或安装 MinerU。需要文档解析及模型问答时，再到右上角“设置”选择本机的 `mineru.exe` 并配置模型。安装包不包含 DeepSeek Harness 或 MinerU。详见[安装说明](docs/INSTALL_CN.md)。

## 使用流程

1. 打开“设置 → 模型接口”，填写 OpenAI 兼容 Base URL、模型名和 API Key；如只使用本地检索，可以跳过。
2. 在“设计助手”中选择项目根目录并填写项目名，创建标准目录；随后用全过程清单持续记录已收资料、缺项和责任备注。
3. 在“资料与解析”中选择文档数据库目录和 `mineru.exe`，保存后点击“检测”。
4. 如需从 DeepSeek Harness Studio 调用，在“设置 → Harness 连接”检查组件是否需要更新；如显示旧版本，点击“更新至当前版本”，然后完全退出并重启 DeepSeek Harness Studio。
5. 在“文档数据库”页创建项目或专业分组，把已有文件归组；导入新 PDF 时也可以直接指定目标分组。
6. 在“知识库问答”中选择智能问答、仅资料库或通用对话，并在范围菜单中选择全部文档、指定分组或单个文档。点击正文引用或文后“打开原文”链接即可核查 PDF 并高亮。
7. 在“文档数据库 → 规范动态监测”登记规范发布网站并选择检查周期。后台计划任务仅在新能源设计助手服务运行期间执行，也可随时点击“全部立即检查”。如需自动汇总公开标准公告并与本机旧版规范比对，请打开“文档数据库 → 规范更新”页签。
8. 在“工具工作台”中按专业筛选或搜索工具；每个工具会在独立窗口中打开。道路坡度设计先插入控制节点，再双击节点按指定方向扩展。选中坡段填写真实距离与设计坡度，至少设置一个已知控制标高后计算网络。
9. 在 DeepSeek Harness 对话中输入 `/specflow-design-review C:\项目\初步设计.docx` 启动完整审查；普通问题由 Agent 调用 `specflow_search`。若返回 `clarify_user`，Harness 会先追问必要工程条件，再重新检索。回答后的原文链接会打开已运行的新能源设计助手。
10. 后续版本可在“设置 → 软件更新”中直接检查、下载和覆盖安装，工程项目、对话、分组和资料库不会被删除。

## 独立运行与 Agent 接入

桌面应用自行启动本地服务，无需浏览器。作为可调度工具时可只启动标准服务：

```powershell
node .\cli.js serve --host 127.0.0.1 --port 8890 --no-open
```

常用接口：

```text
GET   /api/v1/health
GET   /api/v1/capabilities
GET   /api/v1/groups
GET   /api/v1/search?q=消防车道&topK=8&group=<分组ID>
POST  /api/v1/ask
POST  /api/v1/ask/stream
POST  /api/v1/chat/images
GET   /api/v1/chat/images/:id
GET   /api/v1/conversations?summary=1
GET   /api/v1/workspace
PATCH /api/v1/workspace
POST  /api/v1/projects
PATCH /api/v1/projects/:id/checklist/:itemId
GET   /api/v1/spec-monitors
POST  /api/v1/spec-monitors
POST  /api/v1/spec-monitors/check-all
GET   /api/v1/documents/:id/content
GET   /api/v1/documents/:id/source
POST  /api/v1/export/items
PATCH /api/v1/settings
```

响应采用统一成功/错误封装；请求支持 `retrievalMode: auto|knowledge|general`、`conversationId`、多轮 `history`、`groupId` 和 `docIds`。检索与问答响应同时返回 `queryPlan`；信息不足时 `mode=clarification`。引用包含桌面唤醒链接、原始 PDF 链接、页码、条文号和高亮坐标。

## 数据与隐私

- PDF、解析结果、索引、会话与设置默认保存在当前 Windows 用户的应用数据目录或用户指定的数据库目录；
- Harness 的项目、会话与模型凭据仍完全由 DeepSeek Harness Studio 管理；新能源设计助手仅写入本机服务发现记录，并在用户点击安装时增加一个工具插件和一个本地审查 Skill；
- 标题栏余额仅在本机桌面进程中读取 Harness 凭据并访问 DeepSeek 官方余额接口，API Key 不会通过页面桥接返回；
- 多功能计算器保持在用户指定位置运行，安装包和仓库均不复制该可执行文件；
- 更新和覆盖安装不会主动删除资料库；
- 智能/资料库模式会把检索命中的片段发给已配置的 LLM；通用对话只发送对话内容。若使用本地兼容模型，可保持资料不外发；
- 图片原件保存在本机数据目录；发送图片及后续相关追问时，图片会提交给所配置的图像模型。删除会话后，不再被其他会话使用的图片也会移除；
- API Key 不写入仓库，也不会进入 Release 产物。

## 开发与验证

工具图标的矢量源文件位于 [scripts/render-tool-icons.cjs](scripts/render-tool-icons.cjs)。修改后运行 `npm run icons:tools` 即可生成工作台和独立窗口共用的 PNG 文件。

源码开发使用 Node.js 20+。基础工具和集成测试需要 Python 3.10+，Windows 桌面打包还需要 PyInstaller。普通克隆已包含基础子项目。

```powershell
npm ci
python -m pip install -r packages/civil-quantity-calculator/requirements-build.txt
npm run check
npm test
npm run qa:civil
npm run qa:electrical
npm run desktop
npm run build:desktop
```

`npm run build:desktop` 会先准备独立 Node.js 运行时，再生成 Windows x64 安装版和便携版。自动化验证覆盖 Harness 工具与审查 Skill 安装、无内置 Harness 运行时、独立 LLM、分组检索、Codex 式最近对话、文件分组、规范网站监测安全边界与变化检测、道路网络标高传播与冲突校验、更新校验、解析顺序、连续文本块合并、表格、坐标、三种问答模式、引用定位和标准接口。

道路流向动画采用独立实现，并参考了 MIT 许可项目 [tt-a1i/archify](https://github.com/tt-a1i/archify) 的方向感知 trace-motion 设计思路；启用系统“减少动态效果”后会自动停用动画。

更多文档见[安装说明](docs/INSTALL_CN.md) · [API 契约](docs/API.md) · [电气计算助手](docs/ELECTRICAL_CN.md) · [基础和总图工具](docs/CIVIL_TOOLS_CN.md) · [Word 标准化](docs/WORD_FORMAT_CN.md) · [更新机制](docs/UPDATES_CN.md) · [建设场地参数速查](docs/SITE_PARAMETERS_CN.md) · [招投标分析](docs/BID_ANALYZER_CN.md) · [规范更新](docs/STANDARDS_UPDATES_CN.md) · [v0.17.0 更新说明](docs/RELEASE_NOTES_0.17.0_CN.md)
