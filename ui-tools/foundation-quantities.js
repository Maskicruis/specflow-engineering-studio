'use strict';
(async () => {
  const { start, btn, field, table, title, hint, fmt, esc } = Civil;
  const $ = s => document.querySelector(s);
  async function api(op, project, followTop) {
    const response = await fetch('/api/v1/foundations'+(op ? '/'+op : ''), op ? {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({project,followTop})
    } : {});
    const json = await response.json();
    if (!json.ok) throw Object.assign(new Error(json.error.message),{field:json.error.field});
    return json.data;
  }
  const { types,example,newGroup,version } = await api();
  const planned = types.filter(t=>!t.available);
  const takeoff = TakeoffSources.create(types);
  window.SpecFlowTakeoff = takeoff;
  let axis = 'X';
  const metrics = [
    ['excavation_m3','土方开挖','m³'],['backfill_m3','净回填','m³'],['c30_m3','C30 基础与柱','m³'],
    ['c20_m3','C20 垫层','m³'],['rebar_kg','钢筋重量','kg'],['rebar_m3','钢筋体积','m³']
  ];
  const keys = metrics.slice(0,5);
  function restore(project, followTop = !project.column?.enabled && project.column?.bottom_depth_m === .65) {
    const p = structuredClone(project);
    p.followTop = followTop;
    p.levels = p.steps.length;
    return p;
  }
  const restricted = draft => !types.some(t => t.id === draft.foundation_type && t.available);
  function number(value,path) {
    const text = String(value).normalize('NFKC').trim();
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(text) || !Number.isFinite(Number(text)))
      throw Object.assign(new Error('请在标记的输入框中填写有效数值。'),{field:path});
    if (['count','mats','longitudinal_count','step_index'].includes(path.split('.').pop()) && !Number.isSafeInteger(+text))
      throw Object.assign(new Error('数量、根数及层数须填写整数。'),{field:path});
    return +text;
  }
  function prepare(draft) {
    const {followTop,levels,...project} = draft;
    if (restricted(draft)) throw Object.assign(new Error('此类型为预留入口，请切回扩展基础。'),{field:'foundation_type'});
    function parse(row,template,prefix='') {
      for (const [key,value] of Object.entries(template)) {
        if (typeof value !== 'number' || key === 'schema_version') continue;
        try { row[key] = number(row[key],prefix+key); }
        catch (err) {
          if (prefix === 'column.' && (!row.enabled || (!row.rebar_enabled &&
              !['length_m','width_m','height_m','bottom_depth_m'].includes(key)) || (followTop && key === 'bottom_depth_m')))
            row[key] = value;
          else throw err;
        }
      }
    }
    parse(project,example);
    project.steps.forEach((s,i)=>parse(s,example.steps[0],'steps.'+i+'.'));
    project.rebar_groups.forEach((g,i)=>parse(g,newGroup,'rebar_groups.'+i+'.'));
    parse(project.column,example.column,'column.');
    for (const [key,v] of Object.entries(project.benchmarks)) {
      if (String(v).trim() === '') delete project.benchmarks[key];
      else {
        const value = number(v,'benchmarks.'+key);
        if (value<0) throw Object.assign(new Error('基准值必须大于等于 0。'),{field:'benchmarks.'+key});
        project.benchmarks[key] = value;
      }
    }
    return api('calculate',project,followTop);
  }

  const help = `<h3>工程量统计 v${esc(version)}</h3><p>矩形台阶自下向上、同心叠放。垫层外伸和厚度默认各 0.10 m。工作面从垫层外沿算起，放坡系数为水平距离与竖向高度之比。相交基坑需另行核算。</p>
    <h3>柱与配筋</h3><p>自然地面为零，埋深向下为正。每座可选一根同心矩形柱，总高含地下段，嵌入混凝土只计一次。柱净增量计入 C30，地上部分不扣回填。JSON 保存实际柱底埋深，重新打开后可再次勾选跟随。</p>
    <p>钢筋输入半径，Φ12 填 6 mm。网片按两端设筋，间隔向上取整。重量 = π × 半径² × 总长 × 密度，统一换算为米。锚固、搭接、弯钩按图另填附加长度。</p>
    <h3>保存与复核</h3><p>与单机版共用工程 JSON 和计算器。基准按全部座数统计，零基准不计算百分比。查看“明细”可复核公式与假设。程序统计工程量，不进行结构设计验算。</p>`;
  const note = id => `<div class="info" id="${id}"></div>`;
  function form(p,tab) {
    const f=(key,label,unit='',opts={})=>field(p,key,label,unit,opts);
    const grid=(spec,style='three')=>`<div class="grid ${style}">${spec.map(args=>f(...args)).join('')}</div>`;
    if (tab === 0) {
      const project=grid([['name','工程名称','',{text:true}],['foundation_type','基础类型','',{choices:types.map(t=>[t.id,t.label+(t.available?'':'（预留）')])}],['count','同型基础','座']]);
      if (restricted(p)) {
        const item = types.find(t=>t.id===p.foundation_type);
        return project + `<div class="empty" style="margin-top:24px"><h2>${esc(item?.label)} · 预留</h2>
          ${hint('拟支持的参数包括'+item.scope+'。')}${hint('已保留扩展基础的输入。该类型尚未接入算量公式。')}
          ${btn('return','返回扩展基础','primary')} ${btn('directory','查看全部类型')}</div>`;
      }
      const minimum=Math.max(1,...p.rebar_groups.map(b=>+b.step_index+1));
      return project+title('台阶尺寸','从下到上 · m',f('levels','台阶级数','',{flat:true,choices:Array.from({length:10},(_,i)=>[i+1,(i+1)+' 级'])}))+
        (minimum>1?hint('配筋引用第 '+minimum+' 级，减少到该级以下前请先调整相应钢筋组。'):'')+
        `<div class="sheet"><div class="sheet-row sheet-head step-row"><span>级次</span><span>长度 X</span><span>宽度 Y</span><span>高度</span><span>单座 m³</span></div>
        ${p.steps.map((_,i)=>`<div class="sheet-row step-row"><span>${i+1}</span>${['length_m','width_m','height_m'].map((k,j)=>
          f('steps.'+i+'.'+k,'第'+(i+1)+'级'+['长度','宽度','高度'][j],'',{flat:true})).join('')}<b id="vol${i}">—</b></div>`).join('')}</div>`
        + note('step-note') + title('垫层与土方','深度从自然地面量至垫层底')
        + grid([['bedding_extension_m','垫层每侧外伸','m'],['bedding_height_m','垫层厚度','m'],['excavation_depth_m','开挖深度','m'],
                ['working_space_m','每侧工作面','m'],['slope_ratio','放坡系数（水平 / 竖向）'],['other_buried_volume_m3','其他埋置物 / 座','m³']])
        + hint('直壁基坑的放坡系数填 0。其他埋置物只扣回填，勿重复填入已计算的地下柱段。');
    }
    if (tab === 1) {
      const col=p.column;
      return title('居中矩形柱','每座一根',f('column.enabled','计入柱混凝土','',{check:true}))+
        (!col.enabled ? hint('勾选“计入柱混凝土”后可编辑柱截面、柱高、埋深及柱筋。') :
          grid([['column.length_m','柱截面 X 边','m'],['column.width_m','柱截面 Y 边','m'],['column.height_m','柱总高（含地下段）','m'],
                ['column.bottom_depth_m','柱底埋深','m',{disabled:p.followTop}],['followTop','跟随基础顶面','',{check:true}]],'two')+
          note('column-note')+hint('埋深从地面向下量。柱与台阶重叠部分只计一次。取消跟随可指定嵌入深度。')+
          title('纵筋与箍筋','独立于基础配筋',f('column.rebar_enabled','计入柱筋','',{check:true}))+
          (col.rebar_enabled ? grid([
            ['column.cover_mm','柱保护层','mm'],['column.longitudinal_grade','纵筋牌号','',{text:true}],['column.tie_grade','箍筋牌号','',{text:true}],
            ['column.longitudinal_radius_mm','纵筋半径','mm'],['column.longitudinal_spacing_mm','纵筋周边间距','mm'],['column.longitudinal_count','纵筋根数（0 自动）','根'],
            ['column.tie_radius_mm','箍筋半径','mm'],['column.tie_spacing_mm','箍筋竖向间距','mm'],['column.tie_extra_length_m','每道箍筋附加长','m'],
            ['column.longitudinal_extra_length_m','每根纵筋附加长','m']])+hint('指定纵筋根数时填入至少 4 根。弯钩、搭接、锚固等请按图计入。') : hint('钢筋合计暂不含柱筋。')));
    }
    if (tab === 2) {
      return title('基础配筋','按半径输入，Φ12 填 6 mm',btn('add','＋ 添加钢筋组','secondary'))+
        grid([['cover_mm','基础保护层','mm'],['steel_density_kg_m3','钢筋密度','kg/m³']],'two')+
        hint('X 向沿长度布置，Y 向沿宽度布置。所有钢筋组独立累加，注意同级同向重复。')+
        p.rebar_groups.map((_,i)=>{
          const prefix = 'rebar_groups.'+i+'.';
          return '<div class="group">'+title('钢筋组 '+(i+1),'',btn('clone/'+i,'复制','secondary')+btn('drop/'+i,'删除','plain remove'))+
            grid([['name','组名','',{text:true}],['step_index','所在台阶','',{choices:p.steps.map((_,j)=>[j,'第 '+(j+1)+' 级'])}],
              ['direction','方向','',{choices:[['X','X'],['Y','Y']]}],['grade','牌号','',{text:true}],
              ['radius_mm','半径','mm'],['spacing_mm','中心间距','mm'],['mats','网片层数','层'],['extra_length_m','每根附加长','m']]
              .map(([k,...rest])=>[prefix+k,...rest]),'four')+note('bar'+i)+'</div>';
        }).join('');
    }
    if (tab === 3) return '<div id="details"></div>';
    return title('基准对比','以全部基础合计为准',btn('capture','用当前合计作基准','secondary')+btn('clear','清空','plain'))+
      '<div class="grid two">'+keys.map(([k,l,u])=>f('benchmarks.'+k,l,u,{placeholder:'留空跳过'})).join('')+
      '</div>'+hint('差值 = 计算合计 − 基准。基准为零时只比较差值。')+'<div id="compare"></div>';
  }

  function edited(p,path) {
    if (path==='levels') {
      const n=+p.levels;
      if (p.rebar_groups.some(g=>+g.step_index >= n)) {
        p.levels=p.steps.length;
        $('#form [data-path="levels"]').value=String(p.levels);
        return true;
      }
      p.steps.splice(n);
      const reduce = v=>Number.isFinite(+v)&&+v>0 ? +Math.max(+v-.6,Math.min(+v,.3)).toFixed(6) : '';
      while (p.steps.length<n) {
        const last = p.steps.at(-1);
        p.steps.push({length_m:reduce(last.length_m),width_m:reduce(last.width_m),height_m:.3});
      }
    }
    if (path==='followTop' && !p.followTop) p.column.bottom_depth_m=$('[data-path="column.bottom_depth_m"]').value;
    return ['levels','foundation_type','column.enabled','column.rebar_enabled','followTop'].includes(path);
  }

  function decorate(p,answer,tab) {
    const res=answer?.result, g=res?.geometry;
    const put = (id, html) => { const node=document.getElementById(id); if (node) node.innerHTML=html; };
    if (tab === 0) {
      p.steps.forEach((_,i)=>put('vol'+i,fmt(g?.step_volumes_m3[i],3)));
      const min=Math.max(1,...p.rebar_groups.map(b=>+b.step_index+1));
      const select=$('[data-path="levels"]');
      if (select) {
        for (const option of select.options) option.disabled=+option.value<min;
        select.title=min>1?'钢筋组引用了第 '+min+' 级，请先调整配筋再减少台阶。':'台阶级数';
      }
      put('step-note',g ? `<span>台阶总高 <b>${fmt(g.footing_height_m,3)} m</b></span>
         <span>基础顶埋深 <b>${fmt(Math.max(0,g.footing_top_depth_m),3)} m</b></span>
         <span>台阶 C30 <b>${fmt(g.footing_concrete_m3,3)} m³</b></span>`:'—');
    }
    if (tab === 1) {
      const depth=$('[data-path="column.bottom_depth_m"]');
      if (depth && p.followTop && g) depth.value=answer.project.column.bottom_depth_m;
      put('column-note',g ? `柱顶标高 ${fmt(-g.column_top_depth_m,3)} m　地下净增 ${fmt(g.column_buried_net_volume_m3,3)} m³　地上 ${fmt(g.column_above_grade_volume_m3,3)} m³`:'—');
    }
    if (tab === 2) p.rebar_groups.forEach((_,i)=>{
      const b=res?.bars[i];
      put('bar'+i,b ? `Φ${b.diameter_mm}　${b.bar_count_per_mat} 根 / 层　实际间距 ${fmt(b.actual_spacing_mm)} mm　单根 ${fmt(b.single_bar_length_m,3)} m　每座 ${fmt(b.weight_per_foundation_kg,3)} kg`:'—');
    });
    if (tab === 3) {
      if (!res) {put('details','等待有效的输入数据。');return;}
      const parts = g.step_volumes_m3.map((v,i)=>['第 '+(i+1)+' 级',v]);
      if (g.column_enabled) parts.push(['柱地下净增',g.column_buried_net_volume_m3],['柱地上净增',g.column_above_grade_volume_m3]);
      parts.push(['C30 合计',res.per_foundation.c30_m3]);
      put('details',title('C30 分解','单位 m³')+
        table(['分项','单座','合计'],parts.map(([k,v])=>[k,fmt(v,3),fmt(v*res.count,3)]))+
        hint(`单座净回填 = 开挖 ${fmt(res.per_foundation.excavation_m3,3)} − 地下 C30 ${fmt(g.buried_concrete_m3,3)} − 垫层 ${fmt(res.per_foundation.c20_m3,3)} − 其他 ${fmt(g.other_buried_volume_per_foundation_m3,3)} m³。柱与基础重叠 ${fmt(g.column_overlap_m3,3)} m³ 已消重。`)+
        title('钢筋明细','工程合计')+
        table(['钢筋组','位置','Φ mm','根数','长度 m','重量 kg'],res.bars.map(b=>[b.name,b.step_index<0?'柱':'第 '+(b.step_index+1)+' 级',b.diameter_mm,b.bar_count_total,fmt(b.total_length_m,3),fmt(b.weight_kg,3)]))+
        title('按牌号与半径汇总')+table(['牌号','半径 mm','总根数','总长 m','体积 m³','重量 kg'],res.steel_schedule.map(b=>
          [b.grade,b.radius_mm,b.bar_count_total,fmt(b.total_length_m,3),fmt(b.volume_m3,6),fmt(b.weight_kg,3)]))+
        '<details><summary>计算公式与计量说明</summary>'+[...res.formulas,...res.warnings].map(hint).join('')+'</details>');
    }
    if (tab===4) {
      $('[data-act="capture"]').disabled=!res;
      put('compare',res ? table(['指标','合计','基准','差值','偏差'], keys.map(([k,label])=>{
        const b=res.benchmarks.find(x=>x.key===k);
        return [label,fmt(res.totals[k],3),fmt(b?.reference,3),fmt(b?.delta,3),b?.delta_percent == null ? '—' : fmt(b.delta_percent)+'%'];
      })) : '');
    }
  }

  function diagram({project:p,result:r}) {
    const g=r.geometry,c=p.column, plan=axis==='plan';
    const dim=axis==='Y'?'width_m':'length_m', pit=g['pit_top_'+dim], depth=p.excavation_depth_m, above=Math.max(0,-g.column_top_depth_m);
    const range=plan?g.pit_top_width_m:depth+above, scale=Math.min(406/pit,192/range);
    const cx=250, y0=129-range*scale/2, base=y0+range*scale;
    const text=(x,y,label)=>`<text x="${x}" y="${y}" text-anchor="middle">${esc(label)}</text>`;
    const rect=(w,t,h,fill,stroke,dash='')=>`<rect x="${cx-w/2}" y="${t}" width="${w}" height="${Math.max(0,h)}" fill="${fill}" stroke="${stroke}" stroke-dasharray="${dash||'none'}"/>`;
    const colors=['#6198c8','#4787c2','#3073b3'];
    let svg='';
    if (plan) {
      const box=(l,w,...attrs)=>rect(l*scale,129-w*scale/2,w*scale,...attrs);
      svg+=box(g.pit_top_length_m,g.pit_top_width_m,'#b4904122','#be9853','6 4');
      svg+=box(g.pit_bottom_length_m,g.pit_bottom_width_m,'none','#be9853','3 3');
      svg+=box(g.bedding_length_m,g.bedding_width_m,'#d3aa5c','#ad8437');
      p.steps.forEach((s,i)=>{svg+=box(s.length_m,s.width_m,colors[i%3],'#245980');});
      if (c.enabled) svg+=box(c.length_m,c.width_m,'#2bb39f','#178974');
      svg+=text(cx,20,`坑口　${fmt(g.pit_top_length_m,3)} × ${fmt(g.pit_top_width_m,3)} m`);
    } else {
      const grade=y0+above*scale, t=pit*scale/2, b=g['pit_bottom_'+dim]*scale/2;
      svg+=`<path d="M${cx-t} ${grade} H${cx+t} L${cx+b} ${base} H${cx-b} Z" fill="#b4904122" stroke="#be9853" stroke-dasharray="6 4"/>
        <path d="M10 ${grade} H490" stroke="#62a690" />`+text(60,grade-7,'地面 ±0.00');
      let y=base-p.bedding_height_m*scale;
      svg+=rect(g['bedding_'+dim]*scale,y,base-y,'#d3aa5c','#ad8437');
      p.steps.forEach((s,i)=>{
        y-=s.height_m*scale;
        svg+=rect(s[dim]*scale,y,s.height_m*scale,colors[i%3],'#245980');
      });
      if (c.enabled) {
        const top=grade+g.column_top_depth_m*scale;
        svg+=rect(c[dim]*scale,top,y-top,'#2bb39f','#178974');
        if (g.column_overlap_m3>0) svg+=rect(c[dim]*scale,y,grade+c.bottom_depth_m*scale-y,'none','#75efcf','4 3');
        svg+=text(cx,top-8,`柱顶 ${fmt(-g.column_top_depth_m,3)} m`);
      }
      svg+=`<path d="M465 ${grade} h10 m-5 0 V${base} m-5 0 h10" stroke="currentColor" fill="none" />
        <text transform="translate(487 ${(grade+base)/2}) rotate(-90)" text-anchor="middle">${fmt(depth,3)} m</text>`;
    }
    svg+=text(cx,248,plan?`底级　${p.steps[0].length_m} × ${p.steps[0].width_m} m`:`底级 ${axis}　${p.steps[0][dim]} m`);
    return `<div class="drawing"><svg viewBox="0 0 500 260" role="img" aria-label="基础几何示意">${svg}</svg></div>`;
  }
  const reportRows = r => metrics.map(([k,l,u])=>[l,u,r.per_foundation[k],r.totals[k]]);
  function summaryHtml(answer) {
    const r=answer.result;
    return '<div class="amounts">'+table(['分项 / 单位','单座','合计 · '+r.count+' 座'],reportRows(r).map(([l,u,one,total],i)=>
      [l+'　'+u,fmt(one,i===5?6:3),fmt(total,i===5?6:3)]))+'</div>'+
      title('基础图示','',`<div class="segmented">${['X','Y','plan'].map(k=>`<button data-act="axis/${k}" aria-pressed="${axis===k}">${k==='plan'?'平面':k+' 向'}</button>`).join('')}${btn('zoom','放大','secondary')}</div>`)+
      diagram(answer)+'<p class="legend">蓝色 · C30 台阶　　绿色 · 柱　　黄色 · C20 垫层</p>';
  }
  function act({op,arg,draft,result,modal,change,render}) {
    if (op==='directory') {
      modal('基础类型目录',title('基础工程',`${types.length-planned.length} 项可计算 · ${planned.length} 项预留`)
        +'<div class="type-directory">'+types.map(t=>`<button data-act="type/${esc(t.id)}" aria-pressed="${t.id===draft.foundation_type}">
          <b>${esc(t.label)}</b><span class="${t.available?'ok':''}">${t.available?'可计算':'预留'}</span>
          <small>${esc(t.scope||'台阶、柱、配筋、垫层与基坑土方')}</small></button>`).join('')+'</div>'
        +hint('点击预留项可查看范围。切换类型会保留当前扩展基础的输入。'));
    }
    if (op==='type' && types.some(t=>t.id===arg)) {
      $('#dialog').close();
      change(p=>{p.foundation_type=arg;},0);
      $('#form').scrollTop=0;
    }
    if (op==='drawing') {
      modal('总图工程量估算 · 预留',hint('计划从 PDF、DWG 或 DXF 提取带页码或图层定位的对象，按专业复核后再补充尺寸、材料和配筋。')
        +table(['分项','拟提取对象','进度'],TakeoffSources.disciplines.map(d=>[d.label,d.scope,'预留']))
        +title('复核流程')+hint('图纸定位 → 核实对象和数量 → 指定基础类型与工程参数 → 按专业汇总')
        +hint('当前未接入图纸识别。不会读取或上传文件，也不会按建筑面积推算混凝土或钢筋。'));
    }
    if (op==='return') change(p=>{p.foundation_type='spread_footing';},0);
    if (op==='capture' && result) change(p=>{p.benchmarks=Object.fromEntries(keys.map(([k])=>[k,result.result.totals[k]]));});
    if (op==='clear') change(p=>{p.benchmarks={};});
    if (op==='add' || op==='clone') {
      change(p=>{
        if (p.rebar_groups.length>=500) throw new Error('最多 500 组钢筋。');
        const g=structuredClone(op==='clone'?p.rebar_groups[+arg]:newGroup);
        g.name=op==='clone'?g.name+' 副本':'钢筋组 '+(p.rebar_groups.length+1);
        if (op==='add' && p.rebar_groups.at(-1)?.direction==='X') g.direction='Y';
        p.rebar_groups.push(g);
      });
      $('#form .group:last-child input')?.select();
    }
    if (op==='drop') change(p=>p.rebar_groups.splice(+arg,1));
    if (op==='axis') {axis=arg;render();}
    if (op==='zoom' && result) modal(axis==='plan'?'基础平面图':'基础剖面 · '+axis+' 向',diagram(result));
  }
  start({
    id:'foundation-quantities', title:'土建结构工程量', discipline:'基础工程量统计', summary:'工程量汇总', help, delay:200,
    tools:btn('directory',`基础类型目录 · ${planned.length} 项预留`,'secondary')+btn('drawing','总图估算 · 预留','secondary'),
    tabs:['基础尺寸','柱与柱筋','基础配筋','明细','基准对比'], example:()=>restore(example),
    empty:()=>restore({...example,name:'未命名工程'}), restore, restricted, form, edited, decorate, summaryHtml, act,
    calculate:prepare, load:p=>api('calculate',p), report:async answer=>(await api('report',answer.project)).csv,
    copy:({result:r})=>[['分项','单位','单座','合计 · '+r.count+' 座'],...reportRows(r)],
    tabFor:key=>key.startsWith('rebar_groups')||['cover_mm','steel_density_kg_m3'].includes(key)?2:key.startsWith('column.')?1:key.startsWith('benchmarks.')?4:0,
    advice:({project:p,result:r})=>r.warnings.find(w=>w.includes('实际等分间距小于直径')) ||
      `${p.steps.length} 级台阶　·　${p.column.enabled?p.column.rebar_enabled?'含柱及柱筋':'含柱，未计柱筋':'未计柱'}　·　基础配筋 ${p.rebar_groups.length} 组　·　工程量统计 v${version}`
  });
})().catch(err=>{ document.querySelector('#workspace').textContent='基础工具加载失败。'+err.message; });
