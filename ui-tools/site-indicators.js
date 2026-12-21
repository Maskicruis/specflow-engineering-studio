'use strict';
(() => {
  const { start, btn, field, table, title, hint, fmt, esc, csv } = Civil;
  const core = SiteIndicators;
  const help = `<h3>总量录入</h3><p>按多功能计算器 1.1.5 的经济指标测算口径。红线面积与总建筑面积必填且大于零。计容面积留空或填 0 时采用总建筑面积。不计容面积独立列示，不自动扣减。</p>
    <p>建筑基底只用于建筑密度及平均层数。建筑系数只取地上构筑物面积与红线面积之比。两项未填时显示“—”。单位造价乘总建筑面积得到估算投资。</p>
    <p>总量录入与单体汇总各自保留草稿，切换不会合并或换算项目。保存、导出和复制均针对当前模式。</p>
    <h3>单体汇总</h3><p>项目用地统一以 m² 输入。各用地分项按平面实占面积互斥划分，未分配部分单列。
    地面车位的占地按实际情况归入道路广场或其他用地，车位数量不再换算面积。</p>
    <p>单体表输入每栋数据，栋数只乘一次。已知全项目汇总量时，保留一行、栋数填 1。
    总建筑面积为地上与地下之和。计容面积留空按地上面积，填 0 表示该行不计容。遇挑高、豁免或地下计容，请直接填写核定计容面积。</p>
    <h3>指标口径</h3><p>绿地率使用核定绿地，留空按实占绿地。核定绿地不参与用地平衡。
    建筑系数与总量录入口径一致，堆场仅参与用地平衡。固定资产投资留空时不计算投资强度。</p>
    <p>“指标明细”逐项显示公式。各地区对计容、绿地折算和工业用地的认定有差异，请按项目要求复核。程序不判定是否符合规划条件。</p>
    <h3>数据来源</h3><p>可手填、从表格粘贴建筑行或打开本工具保存的 JSON。DWG、DXF 与 PDF 为预留接口，本版不会读取或上传图纸。</p>`;
  const headers = ['名称','栋数','基底','地上','地下','计容',''];
  const columns = ['name','count','footprint','above','below','counted'];
  const palette = ['#3a91ee','#896ed3','#dda34e','#7892aa','#19b894','#b97097','var(--empty)'];
  const display = (key,value) => value == null ? '—' : value.toFixed(core.digits(key));
  function totalsForm(p,tab) {
    if (tab) return title('技术经济指标明细','CSV 同时保留计算值与显示值')+'<div id="details"></div>';
    const fieldGroup = keys => '<div class="grid two">'+keys.map(k=>{
      const required = ['site','gross'].includes(k);
      const placeholder = required ? '必填' : k === 'counted' ? '留空或填 0 取总建筑面积' :
        k === 'structures' ? '仅用于建筑系数' : k === 'excluded' ? '单列，不自动扣减' : '选填';
      return field(p,k,core.totalsLabels[k]+(required?' *':''),core.unit(k),{placeholder});
    }).join('')+'</div>';
    return `<div class="project-line">${field(p,'name','项目名称','',{text:true})}
      <small>面积单位 m²　·　* 必填</small></div>`
      +title('用地与建筑面积','红线面积为计算分母')
      +fieldGroup(['site','gross','counted','excluded','footprint','structures','roads','green'])
      +title('停车与造价','按全项目合计')
      +fieldGroup(['parking','unitCost'])
      +hint('单体汇总另存草稿。总图 PDF、DWG、DXF 识别接口已预留。');
  }
  function form(p,tab) {
    if (core.isTotals(p)) return totalsForm(p,tab);
    const inputs = keys => keys.map(k => field(p,k,core.labels[k],core.unit(k),{
      placeholder:k === 'greenCredit' ? '按实占绿地' : k === 'investment' ? '选填' : '请输入'
    })).join('');
    if (tab === 0) return `${title('项目与用地','统一使用平方米')}
      <div class="grid two">${field(p,'name','项目名称','',{text:true})}${inputs(['site'])}</div>
      <div id="land-note" class="info"></div>
      ${title('用地分项','各项面积互不重叠')}
      <div class="grid three">${inputs(['green','roads','other','structures','yard','greenCredit'])}</div>
      ${hint('建筑基底由单体表汇总。核定绿地仅用于绿地率，留空时按实占绿地计算。')}
      ${title('建筑单体','每栋面积 · m²',btn('tab/1','编辑单体 →','secondary'))}
      <div id="building-mini"></div>`;
    if (tab === 1) return `${title('建筑单体','每栋面积 · m²',btn('paste','粘贴表格','secondary')+btn('add','＋ 添加','secondary'))}
      ${hint('如已知项目合计，可仅填一行、栋数填 1。计容留空取地上面积，填 0 则不计容。')}
      <div class="sheet"><div class="sheet-row sheet-head">${headers.map(t=>'<span>'+t+'</span>').join('')}</div>
      ${p.buildings.map((_, i) => `<div class="sheet-row">${columns.map((k,j)=>field(p,'buildings.'+i+'.'+k,headers[j],'',{
        aria:'第'+(i+1)+'行'+headers[j],text:j===0,flat:true,placeholder:j===5?'按地上':''
      })).join('')}<button class="plain remove" title="删除第 ${i+1} 行" aria-label="删除第 ${i+1} 行" data-act="drop/${i}" ${p.buildings.length===1?'disabled':''}>×</button></div>`).join('')}</div>
      <div class="info" id="land-note"></div>${title('汇总','已乘栋数')}<div id="building-mini"></div>`;
    if (tab === 2) return `${title('停车与投资','选填固定资产投资')}<div class="grid three">${inputs(['surfaceParking','garageParking','investment'])}</div>
      ${hint('车位填整数。投资强度统一按固定资产投资额与项目用地面积换算。')}
      <div id="cost-summary"></div>${title('输入方式')}${hint('支持手动录入、粘贴建筑单体表和打开 JSON 工程。')}
      <div class="future"><strong>图纸与 PDF 识别</strong><span>预留接口</span></div>
      ${hint('后续可从图层或页码定位提取候选值，经人工复核后录入。目前请使用已核实的数值。')}`;
    return `${title('技术经济指标明细','按项目合计')}<div id="details"></div>${hint('显示值经过四舍五入，CSV 保留计算精度。')}`;
  }
  function decorate(_,answer) {
    const set = (id,html) => { const el=document.getElementById(id); if (el) el.innerHTML=html; };
    const v = answer?.values;
    set('land-note', !v ? '等待有效的面积数据' :
      `<span>基底合计　<b>${fmt(v.footprint)} m²</b></span><span>${v.remaining ? '未分配　<b>'+fmt(v.remaining)+' m²</b>' : '✓ 用地已平衡'}</span>`);
    set('building-mini',!answer?.project.buildings ? '' : table(['栋数','地上 m²','地下 m²','计容 m²'],
      [[answer.project.buildings.reduce((a,b)=>a+b.count,0),fmt(v.above),fmt(v.below),fmt(v.counted)]]));
    const line = ([k,label,u,value,note])=>[label,u,display(k,value),note];
    const lines = answer?.rows.map(line) || [];
    set('cost-summary',v ? table(['项目','单位','数值'],answer.rows.filter(([k])=>
      ['parking','carsPerHa','carsPerGross','parkingRate','intensity','perMu'].includes(k))
      .map(row=>line(row).slice(0,3))) : '');
    set('details',v ? table(['指标','单位','数值','计算口径'],lines) : '请补全输入。');
  }
  function summaryHtml(answer) {
    const { values:v, parts } = answer;
    const direct = core.isTotals(answer.project);
    const metrics = `<div class="metrics ${direct?'primary-ratios':''}">${answer.rows.slice(0,direct?3:4).map(([key,label,u,value])=>
      `<div data-metric="${key}"><span>${esc(label)}</span><strong>${display(key,value)}<small>${value==null?'':u}</small></strong>
      ${direct?'<small>'+({far:'计容',density:'建筑基底',coefficient:'地上构筑物'})[key]+' ÷ 红线面积</small>':''}</div>`).join('')}</div>`;
    if (direct) {
      const items = answer.rows.filter(([k])=>!['far','density','coefficient','site','hectares','mu','footprint','gross','parking'].includes(k));
      return metrics + title('其他经济技术指标','按已填数据计算')
        +items.map(([k,l,u,n])=>`<div class="indicator" data-metric="${k}"><span>${esc(l)}</span><b>${display(k,n)}</b><small>${u}</small></div>`).join('')
        +`<div class="info"><span>用地 ${fmt(v.hectares,4)} ha　/　${fmt(v.mu)} 亩</span>${btn('tab/1','查看公式','secondary')}</div>`;
    }
    return metrics + `
      <div class="statline"><span>总建筑面积</span><b>${fmt(v.gross)} m²</b><span>机动车位</span><b>${v.parking} 个</b></div>
      ${title('用地平衡',fmt(v.site)+' m²')}
      <div class="stack" aria-label="各用地分项占比">${parts.map(([,label,n],i)=>
        `<i title="${label} ${fmt(n/v.site*100)}%" style="width:${n/v.site*100}%;background:${palette[i]}"></i>`).join('')}</div>
      <div class="land-row land-head"><span>用地类别</span><span>面积 / m²</span><span>占比</span></div>
      ${parts.map(([,label,n],i)=>`<div class="land-row"><span><i style="background:${palette[i]}"></i>${label}</span><b>${fmt(n)}</b><span>${fmt(n/v.site*100)}%</span></div>`).join('')}
      <div class="info"><span>${fmt(v.hectares,4)} ha　/　${fmt(v.mu)} 亩</span><b>${v.remaining?'仍有未分配用地':'✓ 用地已平衡'}</b></div>`;
  }
  function act({op,arg,draft,change,modal}) {
    if (op === 'add') {
      if (draft.buildings.length >= 500) throw new Error('最多支持 500 行建筑数据。');
      change(p=>p.buildings.push({...core.emptyRow(),name:'建筑 '+(p.buildings.length+1)}));
      document.querySelector('.sheet-row:last-child input')?.select();
    }
    if (op === 'drop' && draft.buildings.length > 1) change(p=>p.buildings.splice(+arg,1));
    if (op === 'paste') modal('从 Excel 粘贴建筑明细',`<p>按名称、栋数、基底、地上、地下、计容排列。最后一列可省略。每行一类建筑，无表头，面积单位 m²。</p>
      <textarea id="paste-input" rows="7" aria-label="粘贴建筑明细" placeholder="厂房　2　1200　2400　0　2400"></textarea>
      <p id="paste-error" class="bad" role="alert"></p>${btn('replace','替换单体表','primary')} ${btn('append','追加到末尾')}`);
    if (op === 'replace' || op === 'append') {
      try {
        const list=core.pasteBuildings(document.querySelector('#paste-input').value);
        const buildings=op === 'replace' ? list : draft.buildings.concat(list);
        if (buildings.length > 500) throw new Error('合计最多 500 行。');
        // Validate the rows independently of a partially edited site area.
        core.calculate({...core.blank(),site:1e20,buildings});
        change(p=>{p.buildings=buildings;});
        document.querySelector('#dialog').close();
      } catch(e) { document.querySelector('#paste-error').textContent=e.message; }
    }
  }
  start({
    id:'site-indicators', discipline:'总图与道路', title:'技术经济指标统计', summary:'主要指标', help,
    tools:'<div class="modes" role="group" aria-label="录入模式">'+btn('mode/v2','总量录入')+btn('mode/v1','单体汇总')+'</div>',
    modes:['v2','v1'],modeOf:p=>core.isTotals(p)?'v2':'v1',
    tabsFor:p=>core.isTotals(p)?['总图数据','指标明细']:['项目用地','建筑单体','停车与投资','指标明细'],
    example:mode=>mode==='v1'?core.sample():core.totalsSample(),
    empty:mode=>mode==='v1'?core.blank():core.totalsBlank(),
    restore:p=>core.calculate(p).project, calculate:core.calculate, load:core.calculate, form, summaryHtml, decorate, act,
    report:r=>csv(core.report(r.project)), copy:r=>[['指标','单位','计算值'],...r.rows.map(row=>row.slice(1,4))],
    tabFor:(key,p)=>core.isTotals(p)?0:key.startsWith('buildings') ? 1 : ['investment','surfaceParking','garageParking'].includes(key) ? 2 : 0,
    advice:r=>core.isTotals(r.project)
      ? !r.project.counted ? '计容留空或为 0，已按总建筑面积计算。不计容面积单独列示。'
        : '建筑系数按地上构筑物面积计算。建筑基底仅用于建筑密度和平均层数。'
      : r.values.remaining ? `还有 ${fmt(r.values.remaining)} m² 未分配，请核对用地平衡。`
      : '用地平衡已核对。计容面积和核定绿地请按项目规划口径确认。'
  });
})();
