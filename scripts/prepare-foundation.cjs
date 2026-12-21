'use strict';
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
const source = path.join(root, 'packages', 'civil-quantity-calculator');
const build = path.join(root, '.build', 'foundation');
const cmd = process.platform === 'win32' ? 'python.exe' : 'python3';
const options = { cwd: source, windowsHide: true, stdio: 'inherit' };
execFileSync(cmd, ['-m', 'unittest', 'discover', '-s', 'tests', '-p', 'test_specflow.py'], options);
execFileSync(cmd, ['-m', 'PyInstaller', '--noconfirm', '--clean', '--onedir', '--console',
  '--name', 'SpecFlowFoundation', '--distpath', build, '--specpath', build,
  '--workpath', path.join(build, 'work'), '--icon', path.join(source, 'assets', 'app.ico'),
  path.join(source, 'specflow_engine.py')], options);
const binary = path.join(build, 'SpecFlowFoundation', process.platform === 'win32' ? 'SpecFlowFoundation.exe' : 'SpecFlowFoundation');
const invoke = input => JSON.parse(execFileSync(binary, [], { input: JSON.stringify(input), encoding: 'utf8', windowsHide: true }));
const catalog = invoke({ op: 'catalog' }).data;
const response = invoke({ op: 'calculate', project: catalog.example });
if (!response.ok || Math.abs(response.data.result.totals.c30_m3 - 6.588) > 1e-9) {
  throw new Error('基础引擎打包自检失败');
}
console.log('Embedded foundation engine v' + catalog.version + ' verified.');
