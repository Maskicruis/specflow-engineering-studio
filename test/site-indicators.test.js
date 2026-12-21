'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../ui-modules/site-indicators-core');
const sources = require('../ui-modules/site-sources');

test('site balance, single-building multiplier and planning ratios use independent areas', () => {
  const p = core.sample();
  const { values:v, parts } = core.calculate(p);
  assert.equal(v.footprint,7000);
  assert.equal(v.above,17200);
  assert.equal(v.below,1800);
  assert.equal(v.gross,19000);
  assert.equal(v.counted,22600);
  assert.equal(v.density,35);
  assert.equal(v.far,1.13);
  assert.equal(v.coefficient,44);
  assert.equal(v.greenRate,25);
  assert.equal(v.parking,120);
  assert.equal(v.parkingRate,120/19000*100);
  assert.equal(v.remaining,0);
  assert.equal(parts.reduce((sum,row)=>sum+row[2],0),20000);
  assert.equal(v.mu,30);
  assert.equal(v.intensity,4800);
  assert.equal(v.perMu,320);
});

test('explicit zero counted area and green allowance are distinct from empty values', () => {
  const p=core.sample();
  p.buildings[0].counted=0;
  p.greenCredit=0;
  let v=core.calculate(p).values;
  assert.equal(v.greenRate,0);
  assert.equal(v.remaining,0);
  assert.equal(v.counted,6400);
  p.greenCredit='';
  p.buildings[0].counted=null;
  v=core.calculate(p).values;
  assert.equal(v.greenRate,25);
  assert.equal(v.counted,v.above);
});

test('zero building area and absent investment have no fictitious ratios', () => {
  const p={...core.blank(),site:'１０００'};
  const v=core.calculate(p).values;
  assert.equal(v.parkingRate,null);
  assert.equal(v.intensity,null);
  assert.equal(v.far,0);
  assert.equal(v.remaining,1000);
  assert.equal(core.calculate({...p,investment:0}).values.intensity,0);
});

test('invalid or over-allocated inputs fail with actionable feedback', () => {
  for (const [field,value] of [['site',0],['site',-5],['greenCredit',25000],['roads','NaN'],
    ['green',-1],['investment',Infinity],['garageParking',2.5],['other',true]]) {
    assert.throws(()=>core.calculate({...core.sample(),[field]:value}),e=>e.field===field);
  }
  assert.throws(()=>core.calculate({...core.sample(),site:19999}),/超出/);
  assert.throws(()=>core.calculate({...core.sample(),version:2}),/v1/);
  const p=core.sample();
  p.buildings[0].count='2.1';
  assert.throws(()=>core.calculate(p),e=>e.field==='buildings.0.count');
});

test('spreadsheet rows and project JSON report match, excluding duplicate area', () => {
  const p=core.sample();
  p.buildings=core.pasteBuildings('甲\t2\t2000\t4000\t100\t0\r\n乙\t1\t3000\t5000\t0\r\n');
  const result=core.calculate(p);
  assert.equal(result.values.counted,5000);
  assert.equal(result.values.gross,13200);
  assert.deepEqual(core.calculate(JSON.parse(JSON.stringify(result.project))),result);
  assert.ok(core.report(p).some(row=>row[0]==='容积率' && row[2]===.25));
  assert.throws(()=>core.pasteBuildings('只有两列\t2'),/5 或 6/);
});

test('CAD and PDF readers are opt-in and never overwrite inputs without review',async t=>{
  const p=core.sample();
  assert.deepEqual(sources.available(),[]);
  await assert.rejects(sources.propose(p,{name:'plan.dxf'}),/未接入/);
  const item = {path:'investment',value:8000,unit:'万元',confidence:.89,location:'总图 1 页'};
  const remove=sources.register('pdf',async ({project})=>{
    project.site=1;
    return [item,{...item,path:'buildings.0.above',unit:'m²',value:1000}];
  });
  t.after(remove);
  const proposal=await sources.propose(p,{name:'site.PDF'});
  assert.equal(p.site,20000);
  assert.equal(sources.applyReviewed(p,proposal,[]).values.intensity,4800);
  assert.equal(sources.applyReviewed(p,proposal,[0]).values.intensity,4000);
  assert.equal(sources.applyReviewed(p,proposal,[0]).values.above,17200);
  assert.throws(()=>sources.applyReviewed(p,proposal,[0,0]),/同一字段/);
  p.site=22000;
  assert.throws(()=>sources.applyReviewed(p,proposal,[1]),/重新提取/);
});

test('a drawing adapter rejects unrecognized paths, inconsistent units and missing evidence',async t=>{
  const answer={path:'site',value:40000,unit:'ha',confidence:.95,location:'红线图层'};
  t.after(sources.register('drawing',async()=>[answer]));
  const request=()=>sources.propose(core.sample(),{name:'layout.dwg'});
  await assert.rejects(request(),/单位/);
  answer.unit='m²';
  answer.path='__proto__.site';
  await assert.rejects(request(),/不存在/);
  answer.path='site';answer.location='';
  await assert.rejects(request(),/定位/);
});
