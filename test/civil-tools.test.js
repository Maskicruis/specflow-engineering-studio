'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHttpServer } = require('../src/http-server');
const { DesignToolRegistry } = require('../desktop/design-tools.cjs');

async function workspace(t) {
  const {server}=createHttpServer({service:{}});
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>server.close(resolve)));
  return 'http://127.0.0.1:'+server.address().port;
}
test('both civil tools have a discoverable launch route, assets and unique hotkeys',async t=>{
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'specflow-civil-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const base=await workspace(t);
  const registry=new DesignToolRegistry({dataDir:dir});
  const {items}=registry.list();
  assert.equal(new Set(items.map(i=>i.hotkey)).size,items.length);
  for (const id of ['foundation-quantities','site-indicators']) {
    const tool=items.find(i=>i.id===id);
    assert.equal(tool.launchMode,'window');
    assert.equal(tool.kind,'built-in');
    assert.throws(()=>registry.update(id,{path:'bad.exe'}));
    const page=await fetch(base+tool.route);
    assert.equal(page.status,200);
    const html=await page.text();
    assert.ok(html.includes(tool.name));
    for (const [,asset] of html.matchAll(/(?:href|src)="(\/[^"]+)"/g)) {
      assert.equal((await fetch(base+asset)).status,200,asset);
    }
  }
  assert.equal((await fetch(base+'/tool-assets/specflow_engine.py')).status,404);
});

test('foundation API accepts the native example, calculates counts and exports a fresh report',async t=>{
  const base=await workspace(t)+'/api/v1/foundations';
  const {data}=await (await fetch(base)).json();
  assert.equal(data.types.filter(x=>x.available).length,1);
  assert.equal(data.types.filter(x=>!x.available && x.scope).length,9);
  assert.equal(new Set(data.types.map(t=>t.id)).size,10);
  assert.ok(data.types.some(x=>x.id==='pile' && !x.available));
  const project=require('../packages/civil-quantity-calculator/examples/spread-footing-with-column.json');
  const send=(op,more={})=>fetch(base+'/'+op,{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({project:{...project,count:2,...more}})});
  const response=await (await send('calculate')).json();
  assert.equal(response.ok,true);
  assert.ok(Math.abs(response.data.result.totals.backfill_m3-54.2374528)<1e-9);
  assert.equal(response.data.result.totals.c30_m3,15.084);
  const report=await (await send('report',{count:3,name:'=HYPERLINK(1)'})).json();
  assert.match(report.data.csv,/工程名称,'=HYPERLINK/);
  const c30=report.data.csv.split('\n').find(row=>row.startsWith('C30 混凝土合计')).split(',');
  assert.equal(Number(c30[1]),7.542);
  assert.ok(Math.abs(Number(c30[2])-22.626)<1e-10);
  for (const op of ['calculate','report']) {
    const blocked=await send(op,{foundation_type:'pile'});
    assert.equal(blocked.status,422);
    assert.equal((await blocked.json()).error.field,'foundation_type');
  }
  const invalid=await send('calculate',{excavation_depth_m:0.1});
  assert.equal((await invalid.json()).error.field,'excavation_depth_m');
  assert.equal((await send('open')).status,404);
  assert.equal((await fetch(base+'/calculate',{method:'POST',body:'{}'})).status,415);
});
