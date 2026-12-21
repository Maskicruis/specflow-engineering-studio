'use strict';

// Only the fixed, local, one-request calculator is executable. No user paths.
const { execFile } = require('node:child_process');
const path = require('node:path');

function workerCommand() {
  if (process.versions.electron && require('electron').app.isPackaged) {
    return [path.join(process.resourcesPath, 'foundation-engine', 'SpecFlowFoundation.exe'), []];
  }
  const script = path.resolve(__dirname, '../packages/civil-quantity-calculator/specflow_engine.py');
  return [process.platform === 'win32' ? 'python.exe' : 'python3', ['-I', '-X', 'utf8', script]];
}

let active = 0;
function requestFoundation(op, request = {}) {
  if (!['catalog', 'calculate', 'report'].includes(op)) throw new Error('未知的基础工程操作');
  if (active >= 4) throw Object.assign(new Error('计算繁忙，请稍后重试。'), { status: 429 });
  const data = JSON.stringify({ op, project: request?.project, followTop: request?.followTop === true });
  const [file, args] = workerCommand();
  return new Promise((resolve, reject) => {
    const child = execFile(file, args, { windowsHide: true, timeout: 12000, maxBuffer: 16 * 1024 * 1024 },
      (error, stdout) => {
        active--;
        if (error) {
          const message = args.length
            ? '无法启动基础计算器，请检查 Python 3.10+ 和子项目文件。'
            : '内置基础计算器未正常响应，请检查安装文件。';
          return reject(Object.assign(new Error(message), { status: 503, code: 'CALCULATOR_UNAVAILABLE' }));
        }
        let result;
        try { result = JSON.parse(stdout); }
        catch { return reject(new Error('基础计算结果无法解析。')); }
        if (result.ok) return resolve(result.data);
        reject(Object.assign(new Error(result.message), {
          status: 422, code: 'INVALID_FOUNDATION', field: result.field
        }));
      });
    active++;
    // A worker that exits early also reaches the execFile completion callback.
    child.stdin.on('error', () => {});
    child.stdin.end(data, 'utf8');
  });
}

module.exports = { requestFoundation };
