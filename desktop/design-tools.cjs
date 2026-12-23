'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');

const CALCULATOR_ID = 'calculator';
const DEFAULT_CALCULATOR = 'C:\\Users\\Administrator\\Desktop\\工作任务\\个人工具箱\\设计工具\\多功能计算器.exe';

function readJson(file, fallback = {}) {
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return fallback; }
}

function writeJsonAtomic(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
  fs.renameSync(temporary, file);
}

function normalizeExecutable(value) {
  const target = path.resolve(String(value || '').trim());
  if (!/\.(?:exe|cmd|bat)$/i.test(target)) throw new Error('设计工具必须是 exe、cmd 或 bat 文件');
  return target;
}

class DesignToolRegistry {
  constructor({ dataDir, calculatorPath = process.env.SPECFLOW_CALCULATOR || DEFAULT_CALCULATOR, spawnImpl = spawn } = {}) {
    this.file = path.join(path.resolve(dataDir), 'design-tools.json');
    this.spawnImpl = spawnImpl;
    const stored = readJson(this.file, {});
    this.tools = {
      [CALCULATOR_ID]: {
        id: CALCULATOR_ID,
        name: '多功能计算器',
        description: '调用已配置的本地工程计算程序，适合常用公式与数值计算',
        category: 'general',
        discipline: '通用计算',
        icon: '/tool-icons/calculator.png',
        launchMode: 'external',
        path: String(stored?.tools?.[CALCULATOR_ID]?.path || calculatorPath),
        hotkey: 'Ctrl+Alt+C',
        kind: 'executable'
      }
    };
    this.persist();
  }

  persist() { writeJsonAtomic(this.file, { schemaVersion: 1, tools: this.tools }); }

  publicTool(tool) { return { ...tool, available: Boolean(tool.path && fs.existsSync(tool.path)) }; }

  list() {
    return {
      items: [this.publicTool(this.tools[CALCULATOR_ID]), {
        id: 'foundation-quantities', name: '土建结构工程量', description: '基础工程量统计，含扩展基础、柱与钢筋。另有 9 类基础及总图估算预留入口',
        category: 'structure', discipline: '土建结构', icon: '/tool-icons/foundation-quantities.png', launchMode: 'window', route: '/tools/foundation-quantities',
        hotkey: 'Ctrl+Alt+F', kind: 'built-in', available: true
      }, {
        id: 'site-indicators', name: '技术经济指标统计', description: '总图经济指标，按总量或单体计算容积率、建筑密度、建筑系数、停车与投资',
        category: 'site', discipline: '总图与道路', icon: '/tool-icons/site-indicators.png', launchMode: 'window', route: '/tools/site-indicators',
        hotkey: 'Ctrl+Alt+E', kind: 'built-in', available: true
      }, {
        id: 'electrical', name: '电气计算助手', description: '风机箱变间电缆选型、高压电缆选型、无功补偿计算与报告打印',
        category: 'electrical', discipline: '电气', icon: '/tool-icons/electrical.png', launchMode: 'window', route: '/tools/electrical',
        hotkey: 'Ctrl+Alt+D', kind: 'built-in', available: true
      }, {
        id: 'road-slope', name: '道路排水坡度设计', description: '根据实际距离、坡向和控制标高计算逐节点排水网络', category: 'site', discipline: '总图与道路', icon: '/tool-icons/road-slope.png', launchMode: 'window', route: '/tools/road-slope', hotkey: 'Ctrl+Alt+R', kind: 'built-in', available: true
      }, {
        id: 'word-format', name: 'Word 格式标准化', description: '随附 V35.1 VBA 统一格式，可选 LLM 结构审查并在确认后生成独立副本', category: 'document', discipline: '工程文档', icon: '/tool-icons/word-format.png', launchMode: 'window', route: '/tools/word-format', hotkey: 'Ctrl+Alt+W', kind: 'built-in', available: true
      }]
    };
  }

  update(id, patch = {}) {
    const tool = this.tools[String(id || '')];
    if (!tool) throw new Error('设计工具不存在');
    if (patch.path !== undefined) tool.path = normalizeExecutable(patch.path);
    this.persist();
    return this.publicTool(tool);
  }

  launch(id) {
    const tool = this.tools[String(id || '')];
    if (!tool) throw new Error('设计工具不存在');
    const executable = normalizeExecutable(tool.path);
    if (!fs.existsSync(executable) || !fs.statSync(executable).isFile()) throw new Error('未找到多功能计算器，请在设置中选择程序文件');
    const child = this.spawnImpl(executable, [], { detached: true, stdio: 'ignore', windowsHide: false });
    if (child && typeof child.unref === 'function') child.unref();
    return { launched: true, id: tool.id, name: tool.name, path: executable };
  }
}

module.exports = { CALCULATOR_ID, DEFAULT_CALCULATOR, DesignToolRegistry, normalizeExecutable };
