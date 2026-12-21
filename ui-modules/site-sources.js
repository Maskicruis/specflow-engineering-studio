'use strict';

// Future CAD/PDF readers supply evidence. No reader or upload service is active by default.
(function (root, factory) {
  if (typeof module === 'object') module.exports = factory(require('./site-indicators-core'));
  else root.SiteSources = factory(root.SiteIndicators);
})(globalThis, function (core) {
  const formats = Object.freeze({ pdf: ['pdf'], drawing: ['dwg', 'dxf'] });
  const registry = new Map();

  function register(kind, reader) {
    if (!Object.hasOwn(formats, kind) || typeof reader !== 'function' || registry.has(kind))
      throw new Error('输入适配器无效或重复登记。');
    registry.set(kind, reader);
    return () => registry.delete(kind);
  }

  function fieldInfo(project, path) {
    const totals = core.isTotals(project);
    if (Object.hasOwn(totals ? core.totalsLabels : core.labels, path)) return { target: project, key: path };
    const match = /^buildings\.(0|[1-9]\d*)\.(count|above|below|footprint|counted)$/.exec(path);
    if (totals || !match || !project.buildings[Number(match[1])]) throw new Error('字段或单体行不存在。');
    return { target: project.buildings[Number(match[1])], key: match[2] };
  }

  function validate(project, candidate) {
    const { path, value, unit, confidence, location } = candidate;
    if (typeof path !== 'string' || !Number.isFinite(value) || value < 0 ||
        !Number.isFinite(confidence) || confidence < 0 || confidence > 1 ||
        typeof location !== 'string' || !location.trim()) throw new Error('候选值须含有限数值、置信度和页码或图层定位。');
    if (unit !== core.unit(fieldInfo(project, path).key)) throw new Error('候选值与字段单位不一致。');
    return { path, value, unit, confidence, location };
  }

  async function propose(project, file, { signal } = {}) {
    const name = String(file?.name || '');
    const ext = name.split('.').pop().toLowerCase();
    const kind = Object.keys(formats).find(key => formats[key].includes(ext));
    if (!kind || !registry.has(kind)) throw new Error('该文件的识别接口尚未接入，请手动录入。');
    signal?.throwIfAborted();
    const items = await registry.get(kind)({ file, signal, project: structuredClone(project) });
    signal?.throwIfAborted();
    if (!Array.isArray(items)) throw new Error('识别结果应为候选值列表。');
    return { source: name, kind, original: JSON.stringify(project), items: items.map(item => validate(project, item)) };
  }

  function applyReviewed(project, proposal, acceptedIndices) {
    if (!Array.isArray(acceptedIndices) || proposal.original !== JSON.stringify(project))
      throw new Error('需指定已复核的候选项，工程变更后须重新提取。');
    const next = structuredClone(project);
    const seen = new Set();
    for (const i of acceptedIndices) {
      if (!Number.isInteger(i) || !proposal.items[i]) throw new Error('无法定位候选值。');
      const { path, value } = validate(next, proposal.items[i]);
      if (seen.has(path)) throw new Error('同一字段只可选择一个候选值。');
      seen.add(path);
      const { target, key } = fieldInfo(next, path);
      target[key] = value;
    }
    return core.calculate(next);
  }
  return { formats, register, propose, applyReviewed, available: () => [...registry.keys()] };
});
