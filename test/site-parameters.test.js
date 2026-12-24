'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const test = require('node:test');
const { DesignToolRegistry } = require('../desktop/design-tools.cjs');
const { createHttpServer } = require('../src/http-server');

const root = path.resolve(__dirname, '..');
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('site-parameters is registered as a built-in tool with its own icon', () => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'site-parameters-'));
  try {
    const { items } = new DesignToolRegistry({ dataDir }).list();
    assert.equal(items.length, 8);
    const tool = items.find(item => item.id === 'site-parameters');
    assert.ok(tool);
    assert.equal(tool.name, '建设场地参数速查');
    assert.equal(tool.launchMode, 'window');
    assert.equal(tool.route, '/tools/site-parameters');
    assert.equal(tool.hotkey, 'Ctrl+Alt+G');
    assert.equal(tool.kind, 'built-in');
    assert.equal(tool.icon, '/tool-icons/site-parameters.png');
    const icon = fs.readFileSync(path.join(root, 'build', 'tool-icons', 'site-parameters.png'));
    assert.deepEqual(icon.subarray(0, 8), pngSignature);
    assert.equal(icon.readUInt32BE(16), 256);
    assert.equal(icon.readUInt32BE(20), 256);
  } finally {
    fs.rmSync(dataDir, { recursive: true, force: true });
  }
});

test('site-parameters page is served as a self-contained tool and carries standards/source markers', async t => {
  const { server } = createHttpServer({ service: {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const response = await fetch(base + '/tools/site-parameters');
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-type') || '', /text\/html/);
  const html = await response.text();
  assert.match(html, /<title>建设场地参数速查 · 新能源设计助手<\/title>/);
  assert.ok(html.includes('rel="icon" href="/tool-icons/site-parameters.png"'));
  for (const marker of ['GB 18306-2015', 'GB 55002-2021', 'GB 50009-2012', '基本地震动峰值加速度', '基本雪压', '场地类别', '第1号修改单', 'window.__APP__']) {
    assert.ok(html.includes(marker), 'missing marker: ' + marker);
  }
  assert.match(html, /vse:\s*STATE\.vse,\s*dov:\s*STATE\.dov/, 'classification context must expose vse/dov for the conclusion text');
  assert.doesNotMatch(html, /<script[^>]+\bsrc=/i, 'tool page should not require external scripts');
  const icon = await fetch(base + '/tool-icons/site-parameters.png');
  assert.equal(icon.status, 200);
  assert.equal(icon.headers.get('content-type'), 'image/png');
});

test('workbench catalogue, hotkey map and capability discovery include site-parameters', () => {
  const ui = fs.readFileSync(path.join(root, 'ui.html'), 'utf8');
  const workspace = fs.readFileSync(path.join(root, 'ui-modules', 'workspace.js'), 'utf8');
  const main = fs.readFileSync(path.join(root, 'desktop', 'main.cjs'), 'utf8');
  const service = fs.readFileSync(path.join(root, 'src', 'service.js'), 'utf8');
  assert.match(ui, /data-tool-launch="site-parameters"/);
  assert.match(ui, /Ctrl \+ Alt \+ G/);
  assert.match(ui, /src="\/tool-icons\/site-parameters\.png"/);
  assert.match(ui, /8 项工具/);
  assert.match(workspace, /site-parameters':'\/tools\/site-parameters/);
  assert.match(workspace, /g:'site-parameters'/);
  assert.match(main, /'site-parameters'/);
  assert.match(main, /\/tools\/site-parameters/);
  assert.match(service, /'site-parameters'/);
  assert.match(service, /path: '\/tools\/site-parameters'/);
});
