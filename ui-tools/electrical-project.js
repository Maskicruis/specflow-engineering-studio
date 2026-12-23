'use strict';

/* ---- 收集 / 应用工程参数（修改说明 V1.4.4 第 3 条） ---- */
function collectProject(){
  const g = id => { const el = $(id); return el ? el.value : ""; };
  const on = id => { const el = $(id); return !!(el && el.checked); };
  return {
    app: "电气计算助手", ver: APP_VER, savedAt: new Date().toISOString(),
    projName: projName(),
    inputs: { power:g("power"), punit:g("punit"), qty:g("qty"), cosphi:g("cosphi"), volt:g("volt"),
              cableLen:g("cableLen"), grdOn:on("grdOn"), grdN:g("grdN") },
    env: { tAir:g("tAir"), tSoil:g("tSoil"), rho:g("rho") },
    conds: CONDS.map(c => ({ k:c.k, on:on("chk_"+c.k) })),
    ui: {
      airMode:g("airMode"), airRows:g("airRows"), airPer:g("airPer"),
      airKcMode:g("airKcMode"), airKc:g("airKc"),
      soilGap:g("soilGap"), soilKcFrom:g("soilKcFrom"), soilKcMode:g("soilKcMode"), soilKc:g("soilKc"),
      ductGap:g("ductGap"), ductKcMode:g("ductKcMode"), ductKc:g("ductKc"),
      trayForm:g("trayForm"), trayLayer:g("trayLayer"), trayPer:g("trayPer"),
      trayKcMode:g("trayKcMode"), trayKc:g("trayKc")
    },
    /* 模块二（高压电缆）输入参数与线路分组 */
    h: {
      projName:g("hProjName"), code:g("hCode"), volt:g("hVolt"), cosphi:g("hCosphi"),
      ik:g("hIk"), tk:g("hTk"), tAir:g("hTAir"), tSoil:g("hTSoil"), rho:g("hRho"), duLim:g("hDuLim"),
      prefSingle:on("hPrefSingle"),
      groups: JSON.parse(JSON.stringify(HGROUPS || []))
    },
    /* 模块三（无功补偿）类别与数据行 */
    q: {
      projName: g("qProjName"),
      kinds: (typeof QKINDS !== "undefined" && QKINDS) ? QKINDS.slice() : [],
      data: (typeof Q !== "undefined" && Q) ? JSON.parse(JSON.stringify(Q)) : null
    },
    curMod: curMod,
    libs: structuredClone(LIBS)
  };
}
/* 应用工程参数：恢复输入、环境、各工况参数与勾选、电缆库，并联动界面 */
function applyProject(cfg){
  if (!cfg || typeof cfg !== "object") return false;
  try{
    const setV = (id, v)=>{ const el = $(id); if (el && v !== undefined && v !== null) el.value = v; };
    const schema = collectProject();
    setV("projName", cfg.projName);
    for (const section of ["inputs", "env", "ui"]){
      for (const key of Object.keys(schema[section])){
        if (key !== "grdOn") setV(key, cfg[section][key]);
      }
    }
    /* 工况内的联动禁用状态 */
    if ($("airMode")){ const c = $("airMode").value === "custom"; $("airRows").disabled = !c; $("airPer").disabled = !c; }
    ["airKcMode","soilKcMode","ductKcMode","trayKcMode"].forEach(id=>{
      if ($(id)) $(id.replace("Mode","")).disabled = $(id).value !== "manual";
    });
    /* 地线数量仅在勾选「考虑地线」时可编辑（V1.4.5 第 3 条） */
    if ($("grdOn")){ $("grdOn").checked = !!cfg.inputs && !!cfg.inputs.grdOn; if ($("grdN")) $("grdN").disabled = !$("grdOn").checked; }
    /* 电缆库（各模块独立） */
    LIBS = {m1:cfg.libs.m1, m2:cfg.libs.m2, m3:cfg.libs.m3 || []};
    /* 模块二输入参数与线路分组（V2.0.1） */
    if (cfg.h && typeof cfg.h === "object"){
      const hm = {"projName":"hProjName","code":"hCode","volt":"hVolt","cosphi":"hCosphi",
                  "ik":"hIk","tk":"hTk","tAir":"hTAir","tSoil":"hTSoil","rho":"hRho","duLim":"hDuLim"};
      Object.keys(hm).forEach(k => setV(hm[k], cfg.h[k]));
      if ($("hPrefSingle")) $("hPrefSingle").checked = (cfg.h.prefSingle === undefined) ? true : !!cfg.h.prefSingle;   /* V2.0.7 第 4 条 */
      if (Array.isArray(cfg.h.groups)){
        HGROUPS = JSON.parse(JSON.stringify(cfg.h.groups));
      }
      renderHGroups(); updateHRhoHint();
    }
    /* 模块三（无功补偿）类别与数据行（V1.0） */
    if (cfg.q && typeof cfg.q === "object"){
      try{
        if (Array.isArray(cfg.q.kinds)){
          QKINDS = cfg.q.kinds.filter(k => Q_KIND_DEF.some(d => d.k === k));
        }
        if (cfg.q.data && typeof cfg.q.data === "object"){
          Q = Object.assign(qDef(), JSON.parse(JSON.stringify(cfg.q.data)));
          if (!Q.u) Q.u = {coll:"", out:""};
          ["box","coll","main","out"].forEach(function(k){ if (!Array.isArray(Q[k])) Q[k] = []; });
          qNormalizeColl();   /* V1.0.2：旧工程文件的「输送功率」字段迁移为「容量」 */
          qNormalizeOut();    /* V1.0.2 修订：送出线路补「线路型号」空值 */
        }
        setV("qProjName", cfg.q.projName || "");
        qSetMarginUI(); qRenderKinds();
      }catch(e){ return false; }
    }
    if (cfg.curMod && MODULES.some(m=>m.k === cfg.curMod)) switchModule(cfg.curMod);
    else { LIB = LIBS[curMod] || LIBS.m1; }
    /* 敷设工况勾选 */
    if (Array.isArray(cfg.conds)){
      const st = {};
      cfg.conds.forEach(x => { if (x && x.k) st[x.k] = !!x.on; });
      CONDS.forEach(c=>{ const chk = $("chk_"+c.k); chk.checked = !!st[c.k];
        $("bd_"+c.k).classList.toggle("hidden", !chk.checked);
        $("cond_"+c.k).classList.toggle("on", chk.checked); });
    }
    updateRhoHint(); buildModBar(); renderProj();
    return true;
  }catch(e){ return false; }
}
function projFileName(name){
  const d = new Date();
  const ds = d.getFullYear() + String(d.getMonth()+1).padStart(2,"0") + String(d.getDate()).padStart(2,"0");
  const safe = String(name || "").replace(/[\\/:*?"<>|\r\n\t]/g, "").trim().slice(0, 100);
  return (safe ? safe + "-" : "") + "电气计算助手-" + ds + ".hnlt";
}
/* 文件名所用工程名称：优先当前模块（模块一 #projName / 模块二 #hProjName），
   当前模块未填时回退取另一模块已填写的名称（同一工程通常两处填同一名称） */
function projNameForFile(){
  const a = activeProjName();
  if (a) return a;
  const el = (curMod === "m2" || curMod === "m3") ? $("projName") : $("hProjName");
  return (el && el.value) ? String(el.value).trim() : "";
}

/* 兼容 V1.0.4 参数标记。仅提取 JSON，忽略旧文件的页面和脚本。 */
function parseProjectText(text){
  if (typeof text !== "string") return null;
  const marker = /window\.__LOAD_CFG__\s*=\s*(?=\{)/.exec(text);
  if (!marker) return null;
  const st = marker.index + marker[0].length;
  let depth = 0, inStr = false, esc = false, q = "";
  for (let p = st; p < text.length; p++){
    const ch = text.charAt(p);
    if (inStr){
      if (esc){ esc = false; continue; }
      if (ch === "\\"){ esc = true; continue; }
      if (ch === q) inStr = false;
      continue;
    }
    if (ch === "\"" || ch === "'"){ inStr = true; q = ch; continue; }
    if (ch === "{") depth++;
    else if (ch === "}"){
      depth--;
      if (depth === 0){
        try{ return JSON.parse(text.slice(st, p + 1), projectField); }catch(e){ return null; }
      }
    }
  }
  return null;
}

function projectField(key, value){
  if (["__proto__", "constructor", "prototype"].includes(key)) throw new Error("无效的工程字段");
  return value;
}

function record(v){
  return !!v && typeof v === "object" && !Array.isArray(v);
}

function scalarFields(row){
  return record(row) && Object.values(row).every(x =>
    x == null || typeof x === "boolean" || Number.isFinite(x) || (typeof x === "string" && x.length <= 4096));
}

// 行号用于更新表格和关联选型结果。拒绝重复行号，避免更新到错误的线路。
function validRows(rows, test, seen = new Set()){
  return Array.isArray(rows) && rows.every(row => {
    if (!record(row) || typeof row.id !== "string" || !/^[a-zA-Z0-9_-]{1,96}$/.test(row.id) || seen.has(row.id)) return false;
    seen.add(row.id);
    return test(row);
  });
}

function validLibraries(libs){
  return record(libs) && [libs.m1, libs.m2, libs.m3 ?? []].every(rows => validRows(rows, e =>
    scalarFields(e) && typeof e.name === "string" && typeof e.type === "string" && ["Cu","Al"].includes(e.mat) &&
    Number.isFinite(Number(e.s)) && Number(e.s) > 0 && Number.isInteger(Number(e.core)) && Number(e.core) > 0));
}

function validProject(cfg){
  if (!record(cfg) || cfg.app !== "电气计算助手" || !MODULES.some(m => m.k === cfg.curMod) ||
      typeof cfg.projName !== "string" || !validLibraries(cfg.libs)) return false;
  const schema = collectProject();
  for (const section of ["inputs", "env", "ui"]){
    if (!scalarFields(cfg[section]) || Object.keys(schema[section]).some(key => !Object.hasOwn(cfg[section], key))) return false;
  }
  if (!Array.isArray(cfg.conds) || cfg.conds.length !== CONDS.length ||
      !CONDS.every(c => cfg.conds.some(x => x?.k === c.k && typeof x.on === "boolean"))) return false;
  if (!record(cfg.h) || !record(cfg.q) || !record(cfg.q.data)) return false;
  const {groups, ...hv} = cfg.h;
  const rowIds = new Set();
  if (!scalarFields(hv) || !Object.keys(schema.h).every(k => Object.hasOwn(cfg.h, k)) ||
      !validRows(groups, g => typeof g.name === "string" && validRows(g.rows, r =>
        scalarFields(r) && ["air", "soil", "tray"].includes(r.lay) &&
        ["from","to","cap","len","m","gap"].every(k => Object.hasOwn(r,k)), rowIds))) return false;
  const {kinds, data, projName} = cfg.q;
  const keys = Q_KIND_DEF.map(d => d.k);
  return typeof projName === "string" && Array.isArray(kinds) && kinds.every(k => keys.includes(k)) &&
    new Set(kinds).size === kinds.length && scalarFields(data.u) &&
    keys.every(k => validRows(data[k], scalarFields));
}

function applyProjectText(text, fileName){
  const cfg = parseProjectText(text);
  if (!validProject(cfg)){
    toast("工程参数不完整或格式不兼容，请选择电气计算助手 V1.0.4 保存的工程。", true);
    return false;
  }
  const previous = collectProject();
  if (!applyProject(cfg)){
    applyProject(previous);
    toast("工程读取失败，已恢复原有参数。", true);
    return false;
  }
  MODULES.forEach(m => invalidateResult(m.k));
  $("cableModal").classList.add("hidden");
  toast("已打开 " + (fileName || "工程") + "，已恢复参数和电缆库，请重新计算。");
  return true;
}

function serializeProject(cfg){
  // 旧版读取器识别该标记。新文件只保存数据，避免把可执行页面写入工程。
  const json = JSON.stringify(cfg).replace(/</g, "\\u003c");
  return "window.__LOAD_CFG__ = " + json + ";\n";
}

const maxProjectBytes = 16 * 1024 * 1024;

function saveProject(){
  const project = collectProject();
  if (!validProject(project)) return toast("无法保存，请检查线路、电缆和字段长度。", true);
  const data = new Blob([serializeProject(project)], {type:"application/octet-stream"});
  if (data.size > maxProjectBytes) return toast("工程超过 16 MB，请精简电缆库或拆分线路分组。", true);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(data);
  a.download = projFileName(projNameForFile());
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}

function openProject(){
  $("projectFile").click();
}

$("projectFile").addEventListener("change", async event => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file) return;
  if (file.size > maxProjectBytes) return toast("工程文件超过 16 MB，请拆分后再导入。", true);
  try { applyProjectText(await file.text(), file.name); }
  catch { toast("无法读取工程文件，请检查文件内容。", true); }
});
