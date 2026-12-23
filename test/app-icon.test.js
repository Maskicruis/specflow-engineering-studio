'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const os = require('node:os');
const { DesignToolRegistry } = require('../desktop/design-tools.cjs');
const { createHttpServer } = require('../src/http-server');

const root = path.resolve(__dirname, '..');
const pngSignature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

test('each tool has distinct artwork shared by the desktop registry, browser catalog and tool tabs', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tool-icons-'));
  t.after(() => fs.rmSync(dataDir, {recursive:true, force:true}));
  const { items } = new DesignToolRegistry({dataDir}).list();
  const { server } = createHttpServer({ service: {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const ui = await (await fetch(base)).text();
  const cards = ui.match(/<article class="tool-card"[^]*?<\/article>/g);
  assert.equal(cards.length, items.length);
  assert.match(ui, /<title>新能源设计助手<\/title>/);
  const pictures = new Set();
  for (const tool of items) {
    assert.equal(tool.icon, `/tool-icons/${tool.id}.png`);
    const card = cards.find(html => html.includes(`data-tool-launch="${tool.id}"`));
    assert.ok(card?.includes(`src="${tool.icon}"`), tool.id);
    const response = await fetch(base + tool.icon);
    assert.equal(response.headers.get('content-type'), 'image/png');
    const png = Buffer.from(await response.arrayBuffer());
    assert.deepEqual(png.subarray(0, 8), pngSignature);
    assert.equal(png.readUInt32BE(16), 256);
    assert.equal(png.readUInt32BE(20), 256);
    pictures.add(png.toString('base64'));
    if (tool.route) {
      const html = await (await fetch(base + tool.route)).text();
      assert.ok(html.includes(`rel="icon" href="${tool.icon}"`), tool.id);
      assert.match(html, / · 新能源设计助手<\/title>/);
    }
  }
  assert.equal(pictures.size, items.length);
  assert.equal((await fetch(base + '/tool-icons/unknown.png')).status, 404);
});

test('application icon has a 512px PNG source', () => {
  const buffer = fs.readFileSync(path.join(root, 'build', 'app.png'));
  assert.deepEqual(buffer.subarray(0, 8), pngSignature);
  assert.equal(buffer.readUInt32BE(16), 512);
  assert.equal(buffer.readUInt32BE(20), 512);
});

test('Windows icon contains crisp frames from 16px through 256px', () => {
  const buffer = fs.readFileSync(path.join(root, 'build', 'app.ico'));
  assert.equal(buffer.readUInt16LE(0), 0);
  assert.equal(buffer.readUInt16LE(2), 1);
  const count = buffer.readUInt16LE(4);
  assert.equal(count, 7);
  const sizes = [];
  for (let index = 0; index < count; index += 1) {
    const entry = 6 + index * 16;
    const size = buffer.readUInt8(entry) || 256;
    const length = buffer.readUInt32LE(entry + 8);
    const offset = buffer.readUInt32LE(entry + 12);
    sizes.push(size);
    assert.equal(buffer.readUInt8(entry + 1) || 256, size);
    assert.equal(buffer.readUInt16LE(entry + 4), 1);
    assert.equal(buffer.readUInt16LE(entry + 6), 32);
    assert.ok(offset + length <= buffer.length);
    assert.deepEqual(buffer.subarray(offset, offset + 8), pngSignature);
  }
  assert.deepEqual(sizes, [16, 24, 32, 48, 64, 128, 256]);
});
