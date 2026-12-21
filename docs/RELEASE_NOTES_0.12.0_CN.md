# SpecFlow Engineering Studio v0.12.0

## 工具工作台新增两项离线工具

- **土建结构 → 基础工程量统计**（Ctrl+Alt+F）。支持 1～10 级矩形台阶式扩展基础、C20 垫层、居中立柱和柱筋。可查看 X / Y 剖面与平面，核算开挖、回填、C30、C20 及钢筋体积和重量，按牌号与半径汇总并与基准对比。可复用[工程量统计 v1.2.0](https://github.com/Maskicruis/civil-quantity-calculator/releases/tag/v1.2.0) 的工程 JSON 和报表。
- **总图与道路 → 技术经济指标统计**（Ctrl+Alt+E）。手填或从 Excel 粘贴建筑单体，计算容积率、建筑密度、绿地率、建筑系数、面积平衡、停车配比与投资强度。计容面积与核定绿地可按项目口径单独输入。
- 两个工具均支持本机草稿、撤销和重做、错误定位、工程 JSON、复制表格和 CSV 报表。安装版和便携版已内置基础引擎，使用这两个工具无需另装 Python 或配置大模型。

## 试算与边界

点击工具内的“示例”即可试算。总图示例为虚拟产业园，项目用地 20,000 m²，计容面积 22,600 m²，容积率 1.130。详见[操作与计量说明](https://github.com/Maskicruis/specflow-engineering-studio/blob/v0.12.0/docs/CIVIL_TOOLS_CN.md)、[示例工程](https://github.com/Maskicruis/specflow-engineering-studio/blob/v0.12.0/docs/examples/site-indicators.json)和[对应 CSV](https://github.com/Maskicruis/specflow-engineering-studio/blob/v0.12.0/docs/examples/site-indicators.csv)。

坡形独立基础、条形基础、筏板基础、桩基础与承台、箱形基础、设备基础已预留入口，选择后暂停计算和导出。PDF、DWG、DXF 预留候选值提取与人工复核接口，本版尚未接入图纸识别。结果用于工程量统计与指标复核，不包含结构设计验算或规划合规判定。

## 集成与验证

[基础工程量子项目](https://github.com/Maskicruis/specflow-engineering-studio/tree/v0.12.0/packages/civil-quantity-calculator)随仓库直接克隆。新工具已加入专业筛选、快捷键和能力清单。通过 128 项工作台测试、60 项独立计算器测试，以及桌面窗口操作、工程往返和报表导出检查。
