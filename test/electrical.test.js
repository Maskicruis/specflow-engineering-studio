'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const vm = require('node:vm');
const { createHttpServer } = require('../src/http-server');
const { DesignToolRegistry } = require('../desktop/design-tools.cjs');

// Run the shipped algorithms with minimal form controls. Electron QA covers actual layout and events.
function workspace(fields = {}) {
  const noop = () => {};
  const context = vm.createContext({
    structuredClone,
    window: { addEventListener: noop },
    document: { getElementById: id => ({
      value: fields[id] ?? '', checked: fields[id] === true, addEventListener: noop
    }) }
  });
  for (const filename of ['electrical.js', 'electrical-project.js']) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'ui-tools', filename), 'utf8');
    vm.runInContext(source, context, { filename });
  }
  return code => vm.runInContext(code, context);
}

test('electrical tool is discoverable and serves only its local UI dependencies', async t => {
  const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'specflow-electrical-'));
  t.after(() => fs.rmSync(dataDir, { recursive: true, force: true }));
  const { items } = new DesignToolRegistry({dataDir}).list();
  const tool = items.find(item => item.id === 'electrical');
  assert.equal(tool.launchMode, 'window');
  assert.equal(tool.hotkey, 'Ctrl+Alt+D');
  assert.equal(tool.discipline, '电气');
  const { server } = createHttpServer({service:{}});
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = 'http://127.0.0.1:' + server.address().port;
  const res = await fetch(base + tool.route);
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /default-src 'none'; script-src 'self'; script-src-attr 'none'/);
  assert.doesNotMatch(html, /<script>|https?:\/\/|\son(click|change|input)=/i);
  const assets = [...html.matchAll(/(?:href|src)="(\/tool-assets\/[^"]+)"/g)].map(m => m[1]);
  assert.equal(assets.length, 5);
  for (const asset of assets) {
    const served = await fetch(base + asset);
    assert.equal(served.status, 200, asset);
    assert.ok((await served.text()).length > 100);
  }
  assert.equal((await fetch(base + '/tool-assets/electrical-project.html')).status, 404);
});

test('reference loads select the same candidates in kW and MW across three laying conditions', () => {
  const fields = { power: '1200', qty: '1', cosphi: '1', punit:'kW', tAir:'30', tSoil:'20',
    rho:'2.0', airMode:'auto', soilGap:'0.25', ductGap:'0.25', chk_air:true, chk_soil:true, chk_duct:true };
  const run = workspace(fields);
  run('LIB = presetLib()');
  for (const [load, unit, count, section] of [['1200','kW',2,240], ['4','MW',7,300], ['6250','kW',12,300]]) {
    fields.power = load;
    fields.punit = unit;
    assert.equal(run('pickRec(enumerateAll(buildCtx())).rec.M'), count);
    assert.equal(run('pickRec(enumerateAll(buildCtx())).rec.e.s'), section);
  }
  fields.cosphi = '0';
  assert.throws(() => run('buildCtx()'), /功率因数/);
});

test('HV line checks require a matching active library and reject infeasible candidates', () => {
  const run = workspace({ hVolt:'35', hCosphi:'1', hTk:'0.15', hTAir:'40', hTSoil:'25', hRho:'1.5',
    hIk:'5', hPrefSingle:true });
  run('HGROUPS=hDefaultGroups(); Object.assign(HGROUPS[0].rows[0], {from:"1",to:"2",cap:"12",len:"1200"})');
  assert.throws(() => run('hCalcAll(hReadCfg())'), /电缆库/);
  run('LIBS.m2=[{id:"test",name:"test",type:"YJV",mat:"Cu",core:3,s:240,u:"35",air:500,soil:410,r:0.1,x:0.12,th:143}]');
  const row = run('hCalcAll(hReadCfg()).groups[0].rows[0]');
  assert.equal(row.rec.cnt, 1);
  assert.ok(Math.abs(row.rec.du - 0.11755102040816327) < 1e-9);
  run('LIBS.m2[0].soil=1');
  assert.equal(run('hCalcAll(hReadCfg()).groups[0].rows[0].rec'), null);
});

test('reactive power requires voltage and reproduces the full four-category example', () => {
  const run = workspace();
  run(`Object.assign(Q.box[0], {s:"5000",sn:"5500",uk:"6",i0:"0.4",n:"5",u:"35"});
       Object.assign(Q.coll[0], {cap:"12",len:"1.2",L:"0.382",C:"0.2"});
       Object.assign(Q.main[0], {sn:"50",uk:"10",i0:"0.5",n:"1",u:"110"});
       Object.assign(Q.out[0], {p:"22",len:"25",L:"1",C:"0.01"});`);
  assert.throws(() => run('qCalc()'), /电压/);
  const result = run('Q.u.coll="36.75"; Q.u.out="115"; qCalc()');
  assert.equal(result.nRows, 4);
  assert.equal(result.totalL.toFixed(6), '6.882709');
  assert.equal(result.totalC.toFixed(6), '0.621175');
});

test('legacy project reader extracts data only and rejects corrupted records', () => {
  const run = workspace({projName:'示例 </script> } " 1'});
  run('LIBS.m1 = presetLib(); HGROUPS=hDefaultGroups(); const text = serializeProject(collectProject())');
  assert.doesNotMatch(run('text'), /<script|<\/script/);
  assert.equal(run('validProject(parseProjectText(text))'), true);
  assert.equal(run('parseProjectText("<script>"+text+"window.test=true;</script>").projName'), '示例 </script> } " 1');
  assert.equal(run('window.test'), undefined);
  assert.equal(run('parseProjectText(text.slice(0, -15))'), null);
  assert.equal(run('parseProjectText(\'window.__LOAD_CFG__ = {"__proto__":{}};\')'), null);
  run('const bad=parseProjectText(text); bad.h.groups[0].rows[0].id="invalid id"');
  assert.equal(run('validProject(bad)'), false);
  run('const dup=parseProjectText(text); dup.libs.m1.push(dup.libs.m1[0])');
  assert.equal(run('validProject(dup)'), false);
});
