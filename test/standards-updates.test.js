'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { createHttpServer } = require('../src/http-server');

const root = path.resolve(__dirname, '..');

test('document database embeds the standards-update page and lazy-loads it in its own tab', () => {
  const ui = fs.readFileSync(path.join(root, 'ui.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'ui-modules', 'workspace.css'), 'utf8');
  assert.match(ui, /data-workspace-page="database"[^>]*data-db-view="documents"/);
  assert.match(ui, /id="databaseTabDocuments"/);
  assert.match(ui, /id="databaseTabStandards"/);
  assert.match(ui, /id="databaseDocumentsView"/);
  assert.match(ui, /id="databaseStandardsView"/);
  assert.match(ui, /id="databaseStandardsFrame"/);
  assert.match(ui, /setDatabaseView\(view\)/);
  assert.match(ui, /\/database\/standards-updates\?embedded=1/);
  assert.match(css, /\.database-view-tabs\{/);
  assert.match(css, /\.database-standards-shell iframe\{/);
  assert.match(fs.readFileSync(path.join(root, 'src', 'service.js'), 'utf8'), /'standards-updates'/);
});

test('standards-update page and its self-contained UI assets are served by SpecFlow', async t => {
  const { server } = createHttpServer({ service: {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;

  const page = await fetch(base + '/database/standards-updates');
  assert.equal(page.status, 200);
  const html = await page.text();
  assert.match(html, /<title>规范更新 · 文档数据库 · 新能源设计助手<\/title>/);
  assert.match(html, /\/app\/standards-updates-app\.js/);
  assert.match(html, /\/app\/standards-updates-client\.js/);
  assert.match(html, /kb-theme/);

  const app = await fetch(base + '/app/standards-updates-app.js');
  assert.equal(app.status, 200);
  assert.match(await app.text(), /\/api\/v1\/standards-updates\//);

  const client = await fetch(base + '/app/standards-updates-client.js');
  assert.equal(client.status, 200);
  assert.ok((await client.text()).length > 100000);
});

test('standards-update HTTP bridge uses the plugin envelope and rejects unknown endpoints without touching the network', async t => {
  const { server } = createHttpServer({ service: {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;

  const unknown = await fetch(base + '/api/v1/standards-updates/not-an-endpoint', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
  });
  assert.equal(unknown.status, 200);
  const unknownBody = await unknown.json();
  assert.equal(unknownBody.ok, false);
  assert.equal(unknownBody.error.code, 'standard-updates/not-found');

  const match = await fetch(base + '/api/v1/standards-updates/kb-match', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}'
  });
  assert.equal(match.status, 200);
  const matchBody = await match.json();
  assert.equal(matchBody.ok, false);
  assert.equal(matchBody.error.code, 'standard-updates/no-snapshot');
});
