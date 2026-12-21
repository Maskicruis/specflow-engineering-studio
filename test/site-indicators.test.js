'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('../ui-modules/site-indicators-core');
const sources = require('../ui-modules/site-sources');

test('MultiCalc 1.1.5 sample matches every displayed ratio and the 2500 yuan/m² cost check', () => {
  const p={...core.totalsSample(),unitCost:2500};
  const result=core.calculate(p);
  const expected={far:'0.0312',density:'3.12',coefficient:'0.08',roadRate:'16.36',counted:'915.20',
    excluded:'287.73',floors:'1.00',grossPerSite:'0.0410',grossPerHa:'410.1',grossPerMu:'27.3',
    carsPerHa:'2.73',carsPerGross:'66.50',estimated:'300.73',landCost:'102.52'};
  for (const [k,v] of Object.entries(expected)) assert.equal(result.values[k].toFixed(core.digits(k)),v,k);
  assert.equal(result.values.coefficient,24/29333.34*100);
  assert.equal(result.values.estimated,1202.93*2500/10000);
  assert.equal(result.values.greenRate,undefined);
  assert.deepEqual(core.calculate(JSON.parse(JSON.stringify(result.project))),result);
  assert.equal(core.report(p).find(row=>row[0]==='建筑系数')[4],'0.08');
});

test('red line input is independent from gross, excluded, counted and footprint areas', () => {
  const p={...core.totalsBlank(),site:10000,gross:5000,excluded:1400};
  const v=core.calculate(p).values;
  assert.equal(v.far,.5);
  assert.equal(v.density,null);
  assert.equal(v.coefficient,null);
  assert.equal(v.floors,undefined);
  assert.equal(v.estimated,undefined);
  assert.equal(core.calculate({...p,counted:0}).values.far,.5);
  const w=core.calculate({...p,counted:7600,footprint:1000,structures:300,green:1500,roads:500,parking:5}).values;
  assert.equal(w.far,.76);
  assert.equal(w.density,10);
  assert.equal(w.coefficient,3);
  assert.equal(w.greenRate,15);
  assert.equal(w.floors,7.6);
  assert.equal(w.carsPerHa,5);
  assert.equal(w.carsPerGross,10);
  assert.equal(core.calculate({...p,structures:0}).values.coefficient,0);
  const detail=core.sample();
  detail.yard=0;
  detail.buildings[0].footprint=300;
  assert.equal(core.calculate(detail).values.coefficient,3);
});

test('totals validate required values, units, integers and finite outputs', () => {
  const p=core.totalsSample();
  for (const [field,value] of [['gross',0],['site',null],['gross',''],['site',-5],['parking',4.4],
    ['excluded',-1],['green','oops'],['unitCost',Infinity],['counted',-1],['structures',false]])
    assert.throws(()=>core.calculate({...p,[field]:value}),e=>e.field===field);
  assert.throws(()=>core.calculate({...p,unitCost:1e308}),/范围/);
  assert.throws(()=>core.calculate({...p,mode:'other'}),/v1/);
});

test('drawing candidates in totals mode accept the correct units and never create building rows',async t=>{
  const p=core.totalsSample();
  const item={path:'unitCost',value:2500,unit:'元/m²',location:'总图表格',confidence:.88};
  t.after(sources.register('pdf',async()=>[item]));
  const proposal=await sources.propose(p,{name:'test.PDF'});
  assert.equal(sources.applyReviewed(p,proposal,[0]).values.estimated,1202.93*2500/10000);
  assert.equal(p.unitCost,null);
  item.path='buildings.0.above';
  await assert.rejects(sources.propose(p,{name:'test.pdf'}),/不存在/);
});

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
  assert.equal(v.coefficient,3);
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
