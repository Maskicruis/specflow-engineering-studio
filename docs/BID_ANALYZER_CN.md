# 招投标分析（BidAnalyzer）

工作台的「经营管理 → 招投标分析」卡片用于启动本机安装的 **BidAnalyzer 招投标分析小工具 v0.5.0**，快捷键 `Ctrl+Alt+B`。它是外部程序：程序文件、界面和许可由 BidAnalyzer 自身提供，本仓库只登记工具、图标、快捷键和可配置的启动路径。

## 本机程序

- 默认位置：`E:\个人工具箱\土建设计\BidAnalyzer_Electron_v0.5.0\BidAnalyzer.exe`。
- 也可通过环境变量 `SPECFLOW_BID_ANALYZER` 指定其他位置的 `BidAnalyzer.exe`。
- 如果提示“未配置”或路径失效，打开设置中的「招投标分析（BidAnalyzer）」一栏，点击“浏览”选择解压目录**外层**的 `BidAnalyzer.exe`（不是 `resources\BidAnalyzer.exe`）并保存。
- 该程序是独立 Electron 桌面程序，需要携带同目录的 `resources`、`locales` 与 DLL 一起使用，不能只移动外层 exe。

## 功能（来自 BidAnalyzer v0.5.0 使用说明）

- **招标文件解析**：形成精简版 Word 报告和 Excel 两张表（投标文件清单 / 响应要点、废标注意事项）。
- **投标文件审查**：上传招标文件与投标文件，形成 Word 审查报告和 Excel 问题清单（P0–P3）。
- **发送前脱敏**（默认开启）与调用 DeepSeek API；文件在本地处理，API Key 保存在本机 `%LOCALAPPDATA%\BidAnalyzer`。
- 设置页可检查 GitHub 更新（后台 BidAnalyzer 程序约 33 MB；外层 Electron 壳升级需重新下载完整压缩包）。

首次使用请按该程序自带的使用说明配置 DeepSeek API Key。网络访问和模型调用由 BidAnalyzer 自身负责，不经过新能源设计助手的本地服务。

## 与仓库其他招投标能力的关系

本仓库的工作台入口直接启动现有 BidAnalyzer 桌面程序，不复制其 250 MB 的 Electron 运行时或闭源后台可执行文件。若只需要在 DeepSeek Harness 中以技能方式做招投标商务分析，可另行使用 MIT 许可的 `dsh-bidding-assistant` 插件（4 个技能 + 只读质量检查工具），两者互不依赖。

## 验证

- `test/bid-analyzer-tool.test.js`：检查 8 项工具注册、图标、快捷键、可配置路径、启动更新和设置 UI 标记。
- 外部程序的界面与计算由 BidAnalyzer 自身实现；新能源设计助手侧仅验证登记与启动链路。

![BidAnalyzer 主界面](assets/bid-analyzer-v0.5.0.png)
