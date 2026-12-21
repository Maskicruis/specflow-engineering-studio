'use strict';

// Drawing readers propose objects. Only a reviewed object with an explicit type may
// proceed to a separate quantity form. No dimensions are inferred from a footprint.
(function (root, factory) {
  if (typeof module === 'object') module.exports = factory();
  else root.TakeoffSources = factory();
})(globalThis, function () {
  const disciplines = [
    {id:'foundation', label:'基础工程', scope:'基础类型、编号、数量与定位'},
    {id:'structure', label:'主体结构', scope:'梁、板、柱、墙等结构构件'},
    {id:'civil', label:'场地土建', scope:'道路、硬化场地、沟道与围墙'}
  ];
  const formats = {pdf:['pdf'], drawing:['dwg','dxf']};
  function create(types) {
    const catalog = new Map(types.map(t=>[t.id,t]));
    const readers = new Map();
    function register(kind, read) {
      if (!Object.hasOwn(formats,kind) || typeof read!=='function' || readers.has(kind))
        throw new Error('总图读取器无效或重复登记。');
      readers.set(kind,read);
      return () => { if (readers.get(kind) === read) readers.delete(kind); };
    }
    function candidate(item) {
      const {id,discipline,name,location,confidence,count,foundationType=null} = item || {};
      if (![id,name,location].every(x=>typeof x==='string' && x.trim() && x.length<=300) ||
          !disciplines.some(d=>d.id===discipline) || !Number.isSafeInteger(count) || count<1 ||
          !Number.isFinite(confidence) || confidence<0 || confidence>1)
        throw new Error('请核对对象编号、专业、名称、数量、图纸定位和置信度。');
      if (foundationType!=null && (discipline!=='foundation' || !catalog.has(foundationType)))
        throw new Error('基础类型与专业不匹配或未登记。');
      return Object.freeze({id:id.trim(),discipline,name:name.trim(),location:location.trim(),confidence,count,foundationType});
    }
    const issued = new WeakSet();
    async function propose(file,{signal}={}) {
      const source=String(file?.name||'');
      const ext=source.match(/\.([^.]+)$/)?.[1].toLowerCase();
      const kind=Object.keys(formats).find(k=>formats[k].includes(ext));
      if (!readers.has(kind)) throw new Error('总图工程量识别尚未接入。');
      signal?.throwIfAborted();
      const raw=await readers.get(kind)({file,signal,types:structuredClone(types)});
      signal?.throwIfAborted();
      if (!Array.isArray(raw)) throw new Error('需要候选对象数组。');
      const items=raw.map(candidate);
      if (new Set(items.map(x=>x.id)).size!==items.length) throw new Error('对象编号重复。');
      const proposal=Object.freeze({source,items:Object.freeze(items)});
      issued.add(proposal);
      return proposal;
    }
    function review(proposal,acceptedIds) {
      if (!issued.has(proposal) || !Array.isArray(acceptedIds) || new Set(acceptedIds).size!==acceptedIds.length)
        throw new Error('请明确选择待复核的对象，不能重复。');
      const byId=new Map(proposal.items.map(item=>[item.id,item]));
      return acceptedIds.map(id=>{
        const item=byId.get(id);
        if (!item) throw new Error('图纸中无此候选对象。');
        const status=item.discipline==='foundation' && !item.foundationType ? 'needs-type'
          : catalog.get(item.foundationType)?.available ? 'needs-dimensions' : 'reserved';
        return {...item,source:proposal.source,status};
      });
    }
    return {register,propose,review,available:()=>[...readers.keys()]};
  }
  return {disciplines,formats,create};
});
