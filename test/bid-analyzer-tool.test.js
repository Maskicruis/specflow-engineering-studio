'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { DesignToolRegistry } = require('../desktop/design-tools.cjs');

const root = path.resolve(__dirname, '..');
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('BidAnalyzer is registered as an external workbench tool with a configurable executable path', () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'bid-analyzer-tool-'));
  try {
    const executable = path.join(dataDir, 'BidAnalyzer.exe');
    fs.writeFileSync(executable, 'stub');
    let launched = '';
    const registry = new DesignToolRegistry({ dataDir, spawnImpl: file => { launched = file; return { unref() {} }; } });
    const { items } = registry.list();
    assert.equal(items.length, 8);
    const tool = items.find(item => item.id === 'bid-analyzer');
    assert.ok(tool);
    assert.equal(tool.name, '招投标分析');
    assert.equal(tool.category, 'business');
    assert.equal(tool.discipline, '市场经营');
    assert.equal(tool.launchMode, 'external');
    assert.equal(tool.hotkey, 'Ctrl+Alt+B');
    assert.equal(tool.icon, '/tool-icons/bid-analyzer.png');
    registry.update('bid-analyzer', { path: executable });
    registry.launch('bid-analyzer');
    assert.equal(launched, executable);
    assert.equal(registry.list().items.find(item => item.id === 'bid-analyzer').available, true);
    assert.throws(() => registry.update('bid-analyzer', { path: path.join(dataDir, 'bad.txt') }), /exe、cmd 或 bat/);
    const icon = fs.readFileSync(path.join(root, 'build', 'tool-icons', 'bid-analyzer.png'));
    assert.deepEqual(icon.subarray(0, 8), pngSignature);
    assert.equal(icon.readUInt32BE(16), 256);
    assert.equal(icon.readUInt32BE(20), 256);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('workbench exposes the bidding-analysis card, path setting, filter and hotkey', () => {
  const ui = fs.readFileSync(path.join(root, 'ui.html'), 'utf8');
  const workspace = fs.readFileSync(path.join(root, 'ui-modules', 'workspace.js'), 'utf8');
  const service = fs.readFileSync(path.join(root, 'src', 'service.js'), 'utf8');
  assert.match(ui, /data-tool-launch="bid-analyzer"/);
  assert.match(ui, /Ctrl \+ Alt \+ B/);
  assert.match(ui, /id="bidAnalyzerPath"/);
  assert.match(ui, /data-tool-filter="business"/);
  assert.match(ui, /src="\/tool-icons\/bid-analyzer\.png"/);
  assert.match(ui, /8 项工具/);
  assert.match(workspace, /async function chooseBidAnalyzer/);
  assert.match(workspace, /async function saveBidAnalyzer/);
  assert.match(workspace, /==='b'.*?launchDesignTool\('bid-analyzer'\)/);
  assert.match(service, /'bid-analyzer'/);
});
