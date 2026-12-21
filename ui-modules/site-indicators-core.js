'use strict';

// Pure, unit-explicit calculation. The browser and Node tests use the same code.
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object') module.exports = api;
  else root.SiteIndicators = api;
})(globalThis, function () {
  const land = {
    site: '用地 / 红线面积', green: '实占绿地', roads: '道路及硬化场地面积', structures: '地上构筑物面积',
    yard: '露天堆场', other: '其他用地', greenCredit: '核定绿地面积'
  };
  const counts = { surfaceParking: '地面车位', garageParking: '地下车位' };
  const building = { footprint: '基底面积', above: '地上建筑面积', below: '地下建筑面积', counted: '计容面积' };
  const labels = { ...land, ...counts, investment: '固定资产投资' };
  const totalsLabels = {
    site: land.site, gross: '总建筑面积', counted: '计容建筑面积', excluded: '不计容建筑面积',
    footprint: '建筑基底面积', structures: land.structures, roads: land.roads, green: '绿地面积',
    parking: '机动车停车位', unitCost: '单位建筑面积造价'
  };
  const unit = key => key === 'investment' ? '万元' : key === 'unitCost' ? '元/m²'
    : Object.hasOwn(counts, key) || key === 'parking' ? '个' : key === 'count' ? '栋' : 'm²';
  const kind = 'specflow.site-indicators';
  const isTotals = p => p?.version === 2 && p.mode === 'totals';
  const totalsBlank = () => ({
    kind, version: 2, mode: 'totals', name: '新建总图方案',
    ...Object.fromEntries(Object.keys(totalsLabels).map(key => [key, null]))
  });
  const totalsSample = () => ({
    ...totalsBlank(), name: '示例 · 总图指标复核', site: 29333.34, gross: 1202.93, counted: 915.2,
    excluded: 287.73, footprint: 915.2, structures: 24, roads: 4800, parking: 8
  });
  const emptyRow = () => ({ name: '建筑 1', count: 1, footprint: 0, above: 0, below: 0, counted: null });
  const blank = () => ({
    kind, version: 1, name: '新建总图方案', site: '', green: 0, roads: 0, structures: 0, yard: 0, other: 0,
    greenCredit: null, investment: null, surfaceParking: 0, garageParking: 0, buildings: [emptyRow()]
  });
  const sample = () => ({
    ...blank(), name: '示例 · 智造产业园', site: 20000, green: 5000, roads: 5400, structures: 600, yard: 1200,
    other: 800, investment: 9600, surfaceParking: 68, garageParking: 52,
    buildings: [
      { name: '生产车间', count: 2, footprint: 2700, above: 5400, below: 0, counted: 8100 },
      { name: '综合楼', count: 1, footprint: 1600, above: 6400, below: 1800, counted: null }
    ]
  });
  function fail(message, field) { throw Object.assign(new Error(message), { field }); }
  function numeric(raw, title, path, optional = false, min = 0, integer = false) {
    if (raw == null || (typeof raw === 'string' && !raw.trim())) {
      if (optional) return null;
      fail('请填写' + title + '。', path);
    }
    const text = String(raw).normalize('NFKC').trim();
    const value = Number(text);
    if (!['number', 'string'].includes(typeof raw) || !/^[+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?$/.test(text)
        || !Number.isFinite(value) || value < min || (integer && !Number.isSafeInteger(value))) {
      fail(`${title}应为${min ? '正' : '非负'}${integer ? '整数' : '数值'}。`, path);
    }
    return value;
  }
  function title(raw, desc, path) {
    if (typeof raw !== 'string' || !raw.trim() || raw.length > 150) fail(desc + '须填写 1 至 150 个字符。', path);
    return raw.trim();
  }
  function readTotals(input) {
    const project = { ...totalsBlank(), name: title(input.name, '项目名称', 'name') };
    for (const [key, label] of Object.entries(totalsLabels)) {
      const required = key === 'site' || key === 'gross';
      project[key] = numeric(input[key], label, key, !required, 0, key === 'parking');
      if (required && !project[key]) fail(label + '必须大于 0。', key);
    }
    return project;
  }
  function readBuildings(input) {
    if (!Array.isArray(input.buildings) || input.buildings.length < 1 || input.buildings.length > 500)
      fail('请提供 1 至 500 行建筑数据。无建筑时保留一行零面积。', 'buildings');
    const project = { kind, version: 1, name: title(input.name, '项目名称', 'name') };
    for (const [key, label] of Object.entries(labels)) {
      project[key] = numeric(input[key], label, key, ['investment','greenCredit'].includes(key), 0, Object.hasOwn(counts,key));
    }
    if (!(project.site > 0)) fail('项目用地面积必须大于 0。', 'site');
    project.buildings = input.buildings.map((b, i) => {
      const path = 'buildings.' + i + '.', ref = '第 ' + (i+1) + ' 行';
      const row = { name: title(b?.name, ref + '名称', path+'name'), count: numeric(b?.count, ref+'栋数', path+'count', false, 1, true) };
      for (const [key, label] of Object.entries(building)) {
        row[key] = numeric(b[key], ref + label, path + key, key === 'counted');
      }
      return row;
    });
    return project;
  }
  function balance(project, footprint) {
    const { site, structures, yard, roads, green, other } = project;
    const parts = [
      ['footprint', '建筑基底', footprint], ['structures', land.structures, structures], ['yard', land.yard, yard],
      ['roads', '道路及硬化场地', roads], ['green', '实占绿地', green], ['other', '其他用地', other]
    ];
    const used = parts.reduce((a, p) => a + p[2], 0);
    const tolerance = 16 * Number.EPSILON * Math.max(used, site);
    const remaining = Math.abs(site-used) <= tolerance ? 0 : site-used;
    if (!Number.isFinite(used) || remaining < 0) {
      const largest = parts.reduce((a, b) => b[2] > a[2] ? b : a);
      fail(`用地分项合计超出项目用地 ${Number((used-site).toPrecision(9))} m²。请核对基底栋数、面积或重复占地。`,
           largest[0] === 'footprint' ? 'buildings.0.footprint' : largest[0]);
    }
    return [...parts, ['remaining','未分配',remaining]];
  }
  const digits = key => ['far','grossPerSite'].includes(key) ? 4 :
    ['grossPerHa','grossPerMu'].includes(key) ? 1 : key === 'parking' ? 0 : key === 'parkingRate' ? 3 : 2;
  function calculate(input) {
    const totals = isTotals(input);
    if (input?.kind !== kind || (!totals && input.version !== 1)) fail('请打开有效的技术经济指标 v1 / v2 工程文件。');
    const project = totals ? readTotals(input) : readBuildings(input);
    const { site, structures, roads, green, unitCost, investment } = project;
    const sum = key => project.buildings.reduce((total, b) => total + b.count * (b[key] ?? b.above), 0);
    const footprint = totals ? project.footprint : sum('footprint');
    const above = totals ? null : sum('above'), below = totals ? null : sum('below');
    const gross = totals ? project.gross : above + below;
    // MultiCalc 1.1.5 falls back to the entire gross area for an empty or zero plot entry.
    // A zero on an individual building row explicitly exempts that row.
    const counted = totals ? project.counted || gross : sum('counted');
    const parking = totals ? project.parking : project.garageParking + project.surfaceParking;
    const credited = project.greenCredit ?? green;
    const parts = totals ? [] : balance(project, footprint);
    if (!totals && credited > site) fail('核定绿地面积不能超过项目用地面积。', 'greenCredit');
    if (!totals && !Number.isSafeInteger(parking)) fail('停车位总数过大。', 'surfaceParking');
    const pct = value => value/site*100;
    const rows = [
      ['far','容积率','',counted/site,'计容建筑面积 ÷ 红线面积'],
      ['density','建筑密度','%',footprint == null ? null : pct(footprint),'建筑基底面积 ÷ 红线面积 × 100%'],
      ['coefficient','建筑系数','%',structures == null ? null : pct(structures),'地上构筑物面积 ÷ 红线面积 × 100%']
    ];
    if (!totals || credited > 0) rows.push(['greenRate','绿地率','%',pct(credited),'计入绿地 ÷ 红线面积 × 100%']);
    if (!totals || roads > 0) rows.push(['roadRate','道路及硬化场地率','%',pct(roads),'道路及硬化场地面积 ÷ 红线面积 × 100%']);
    rows.push(['counted','计容建筑面积','m²',counted, totals ? (project.counted ? '按填写值' : '留空或填 0，取总建筑面积') : '单栋计容留空取地上面积，按栋数汇总']);
    if (totals && project.excluded != null) rows.push(['excluded','不计容建筑面积','m²',project.excluded,'独立列示，不再从计容面积扣减']);
    if (footprint > 0) rows.push(['floors','平均层数','层',counted/footprint,'计容建筑面积 ÷ 建筑基底面积']);
    rows.push(
      ['grossPerSite','单位用地建筑面积','m²/m²',gross/site,'总建筑面积 ÷ 红线面积'],
      ['grossPerHa','每公顷用地建筑面积','m²/hm²',gross/(site/10000),'总建筑面积 ÷ (红线面积 / 10000)'],
      ['grossPerMu','每亩用地建筑面积','m²/亩',gross/(site/666.6667),'总建筑面积 ÷ (红线面积 / 666.6667)']);
    if (parking > 0) {
      rows.push(['carsPerHa','每公顷机动车位','个/hm²',parking/(site/10000),'机动车位 ÷ 用地公顷数']);
      if (gross > 0) rows.push(['carsPerGross','每万平方米建面机动车位','个/万 m²',parking/(gross/10000),'机动车位 ÷ (总建筑面积 / 10000)']);
    }
    if (unitCost > 0) rows.push(
      ['estimated','估算总投资','万元',gross*unitCost/10000,'总建筑面积 × 单位造价 ÷ 10000'],
      ['landCost','单位用地投资','元/m²',gross*unitCost/site,'总建筑面积 × 单位造价 ÷ 红线面积']);
    rows.push(
      ['site','红线面积','m²',site,'用地范围'],
      ['hectares','用地折合','ha',site/10000,'项目用地 ÷ 10,000'],
      ['mu','用地折合','亩',site*0.0015,'项目用地 × 0.0015'],
      ['footprint','建筑基底','m²',footprint,totals ? '按填写值' : '合计单栋基底 × 栋数'],
      ['gross','总建筑面积','m²',gross,totals ? '按填写值' : '地上建筑面积 + 地下建筑面积'],
      ['parking','机动车位','个',parking,totals ? '按填写值' : '地面车位 + 地下车位']);
    if (!totals) rows.push(
      ['above','地上建筑面积','m²',above,'合计单栋地上面积 × 栋数'],
      ['below','地下建筑面积','m²',below,'合计单栋地下面积 × 栋数'],
      ['credited','计入绿地','m²',credited,project.greenCredit == null ? '采用实占绿地' : '采用手填核定面积'],
      ['remaining','未分配用地','m²',parts.at(-1)[2],'项目用地 − 互斥用地分项合计'],
      ['parkingRate','停车配比','个/100 m²',gross ? parking/gross*100 : null,'机动车位 ÷ 总建筑面积 × 100'],
      ['intensity','固定资产投资强度','万元/ha',investment == null ? null : investment/(site/10000),'固定资产投资 ÷ 用地公顷数'],
      ['perMu','亩均固定资产投资','万元/亩',investment == null ? null : investment/(site*0.0015),'固定资产投资 ÷ 用地亩数']
    );
    if (rows.some(r => r[3] !== null && !Number.isFinite(r[3]))) fail('计算结果超出范围，请检查面积或数量。', 'site');
    return { project, parts, rows,
      values: Object.fromEntries(rows.map(r => [r[0],r[3]])) };
  }

  function pasteBuildings(text) {
    const lines = String(text).trimEnd().split(/\r?\n/).filter(s => s.trim());
    if (lines.length < 1 || lines.length > 500) fail('请粘贴 1 至 500 行无表头的数据。');
    return lines.map((line, i) => {
      const cells = line.split('\t');
      if (cells.length < 5 || cells.length > 6) fail(`第 ${i+1} 行须有 5 或 6 列，请直接复制表格区域。`);
      const [name,count,footprint,above,below,counted] = cells;
      return {name,count,footprint,above,below,counted: counted || null};
    });
  }

  function report(input) {
    const {project, rows, parts} = calculate(input);
    const totals = isTotals(project);
    const fields = totals ? totalsLabels : labels;
    const header = [
      ['总图技术经济指标', project.name, totals ? '总量录入' : '单体汇总'], ['指标','单位','计算值','计算口径','显示值'],
      ...rows.map(([key,label,u,value,note]) => [label,u,value,note,value == null ? '—' : value.toFixed(digits(key))]), [],
      ['原始输入','单位','数值'], ...Object.entries(fields).map(([key,label]) => [label,unit(key),project[key]]), []
    ];
    if (totals) return [...header,['计量说明','按多功能计算器 1.1.5 口径。计容留空或填 0 时按总建筑面积计算。']];
    return [
      ...header,
      ['用地平衡','面积 (m²)','占比 (%)'], ...parts.map(([,label,n]) => [label,n,n/project.site*100]), [],
      ['建筑单体','栋数','单栋基底 (m²)','单栋地上 (m²)','单栋地下 (m²)','单栋计容 (m²，空值按地上面积)'],
      ...project.buildings.map(b => [b.name,b.count,b.footprint,b.above,b.below,b.counted]),
      [], ['计量说明','各用地分项按不重叠的平面面积统计。计容和绿地认定按项目口径填写，未作合规判定。']
    ];
  }
  return { blank, sample, emptyRow, calculate, report, labels, building, unit, pasteBuildings,
    totalsBlank, totalsSample, totalsLabels, isTotals, digits };
});
