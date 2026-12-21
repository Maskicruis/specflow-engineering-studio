# SpecFlow Engineering Studio v0.13.0

## 总图经济指标修正

在“总图与道路 → 技术经济指标统计”（Ctrl+Alt+E）选择“总量录入”。红线面积和总建筑面积必填，另支持计容与不计容建筑面积、建筑基底、地上构筑物、道路及硬化场地、绿地、机动车位、单位造价。

- 建筑系数修正为地上构筑物面积 ÷ 红线面积 × 100%。楼栋基底和堆场不再计入。容积率显示四位小数，建筑密度及建筑系数显示百分数。
- 对照多功能计算器 1.1.5 的示例，容积率为 0.0312、建筑密度为 3.12%、建筑系数为 0.08%。总量录入时计容面积留空或为 0 按总建筑面积计算，不计容面积独立列示。
- 增加平均层数、道路及硬化场地率、单位用地建筑面积、每公顷及每亩建筑面积、车位密度、估算总投资和单位用地投资。CSV 同时保留计算值和显示值。
- “单体汇总”仍支持原工程、Excel 粘贴、用地平衡和固定资产投资强度，两个模式各自保留草稿。旧版产业园示例的建筑系数由 44% 修正为 3%。请核对原构筑物和道路数据的范围并重新导出旧报表。

[总量示例](https://github.com/Maskicruis/specflow-engineering-studio/blob/v0.13.0/docs/examples/site-totals.json) · [核算报表](https://github.com/Maskicruis/specflow-engineering-studio/blob/v0.13.0/docs/examples/site-totals.csv) · [操作说明](https://github.com/Maskicruis/specflow-engineering-studio/blob/v0.13.0/docs/CIVIL_TOOLS_CN.md)

## 土建结构工作台

“土建结构工程量”（Ctrl+Alt+F）增加“基础类型目录”。[工程量统计 v1.3.0](https://github.com/Maskicruis/civil-quantity-calculator/releases/tag/v1.3.0) 的矩形台阶式扩展基础可直接计算。坡形独立基础、杯口基础、条形基础、联合基础、筏板基础、桩基础与承台、箱形基础、沉井基础和设备基础均预留独立位置。选择预留类型时暂停计算和导出，返回后恢复原输入。

“总图估算”预留场地土建、基础、主体结构三类对象的读取与审查接口。当前尚未接入自动图纸识别，不会读取或上传 DWG、DXF 或 PDF。

本版通过 134 项工作台测试和 61 项独立计算器测试，并在不使用系统 Python 的环境验证了便携版两个工具。
