'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const { create } = require('../ui-modules/takeoff-sources');
const types=[{id:'spread_footing',available:true},{id:'raft',available:false}];
const item={discipline:'foundation',name:'J1',id:'A',location:'基础层 1/A',count:2,confidence:.93};

test('review a drawing object without assigning any guessed engineering quantities',async()=>{
  const tools=create(types), file={name:'site.DWG'};
  await assert.rejects(tools.propose(file),/未接入/);
  const unregister=tools.register('drawing',async ({types})=>{
    types[1].available=true;
    return [item,{...item,id:'B',foundationType:'spread_footing'},{...item,id:'C',foundationType:'raft'},
      {...item,id:'D',discipline:'civil',name:'道路'},{...item,id:'E',discipline:'structure',name:'柱'}];
  });
  const proposal=await tools.propose(file);
  assert.deepEqual(tools.review(proposal,[]),[]);
  const rows=tools.review(proposal,['A','B','C','D','E']);
  assert.deepEqual(rows.map(x=>x.status),['needs-type','needs-dimensions','reserved','reserved','reserved']);
  assert.equal(rows[1].source,'site.DWG');
  assert.equal(rows[1].count,2);
  assert.ok(rows.every(x=>!('totals' in x)));
  assert.equal(types[1].available,false);
  assert.throws(()=>tools.review(proposal,['A','A']),/重复/);
  assert.throws(()=>tools.review(proposal,['missing']),/无此/);
  assert.throws(()=>tools.review({...proposal},['B']),/复核/);
  unregister();
  assert.deepEqual(tools.available(),[]);
});

test('reject ambiguous or unsupported takeoff evidence and honour cancellation',async()=>{
  const tools=create(types);
  let records;
  tools.register('pdf',async()=>records);
  for (const patch of [{count:0},{location:''},{foundationType:'other'},{confidence:2},{discipline:'other'}]) {
    records=[{...item,...patch}];
    await assert.rejects(tools.propose({name:'site.pdf'}));
  }
  records=[item,item];
  await assert.rejects(tools.propose({name:'site.pdf'}),/重复/);
  await assert.rejects(tools.propose({name:'site.pdf'},{signal:AbortSignal.abort()}),{name:'AbortError'});
});
