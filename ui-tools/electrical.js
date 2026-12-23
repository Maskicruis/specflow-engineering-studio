'use strict';

/* ---------------- 第一部分：校正系数数据表 ---------------- */

/* 表 B.52.14 空气环境温度校正系数（XLPE / EPR 列，基准 30℃ = 1.00） */
const T_AIR = [[10,1.15],[15,1.12],[20,1.08],[25,1.04],[30,1.00],[35,0.96],[40,0.91],[45,0.87],
               [50,0.82],[55,0.76],[60,0.71],[65,0.65],[70,0.58],[75,0.50],[80,0.41]];
/* 表 B.52.15 土壤（地下）环境温度校正系数（XLPE / EPR 列，基准 20℃ = 1.00） */
const T_SOIL = [[10,1.07],[15,1.04],[20,1.00],[25,0.96],[30,0.93],[35,0.89],[40,0.85],[45,0.80],
                [50,0.76],[55,0.71],[60,0.65],[65,0.60],[70,0.53],[75,0.46],[80,0.38]];
/* 表 B.52.16 土壤热阻系数校正系数（基准 2.5 K·m/W = 1.00） */
const RHO_BURIED = [[0.5,1.88],[0.7,1.62],[1.0,1.50],[1.5,1.28],[2.0,1.12],[2.5,1.00],[3.0,0.90]];  // 直埋电缆
const RHO_DUCT   = [[0.5,1.28],[0.7,1.20],[1.0,1.18],[1.5,1.10],[2.0,1.05],[2.5,1.00],[3.0,0.96]];  // 埋地管槽中电缆

/* 表 B.52.18 多回路直埋电缆降低系数 [回路数, [无间距, 一根外径, 0.125m, 0.25m, 0.5m]] */
const KC_BURIED = [
  [2,[0.75,0.80,0.85,0.90,0.90]],[3,[0.65,0.70,0.75,0.80,0.85]],[4,[0.60,0.60,0.70,0.75,0.80]],
  [5,[0.55,0.55,0.65,0.70,0.80]],[6,[0.50,0.55,0.60,0.70,0.80]],[7,[0.45,0.51,0.59,0.67,0.76]],
  [8,[0.43,0.48,0.57,0.65,0.75]],[9,[0.41,0.46,0.55,0.63,0.74]],[12,[0.36,0.42,0.51,0.59,0.71]],
  [16,[0.32,0.38,0.47,0.56,0.68]],[20,[0.29,0.35,0.44,0.53,0.66]]];
const BURIED_GAP = [["0","无间距（相互接触）"],["De","一根电缆外径"],["0.125","间距 0.125 m"],["0.25","间距 0.25 m"],["0.5","间距 0.5 m"]];

/* 表 B.52.19 A) 单路管槽内多芯电缆降低系数 [根数, [无间距, 0.25m, 0.5m, 1.0m]] */
const KC_DUCT = [
  [2,[0.85,0.90,0.95,0.95]],[3,[0.75,0.85,0.90,0.95]],[4,[0.70,0.80,0.85,0.90]],[5,[0.65,0.80,0.85,0.90]],
  [6,[0.60,0.80,0.80,0.90]],[7,[0.57,0.76,0.80,0.88]],[8,[0.54,0.74,0.78,0.88]],[9,[0.52,0.73,0.77,0.87]],
  [10,[0.49,0.72,0.76,0.86]],[11,[0.47,0.70,0.75,0.86]],[12,[0.45,0.69,0.74,0.85]],[13,[0.44,0.68,0.73,0.85]],
  [14,[0.42,0.68,0.72,0.84]],[15,[0.41,0.67,0.72,0.84]],[16,[0.39,0.66,0.71,0.83]],[17,[0.38,0.65,0.70,0.83]],
  [18,[0.37,0.65,0.70,0.83]],[19,[0.35,0.64,0.69,0.82]],[20,[0.34,0.63,0.68,0.82]]];
const DUCT_GAP = [["0","无间距（相互接触）"],["0.25","管槽间距 0.25 m"],["0.5","管槽间距 0.50 m"],["1.0","管槽间距 1.00 m"]];

/* 表 B.52.20 梯架（梯级式）有间距敷设 —— 空气中有间距排列 [排数, 每排数量 1/2/3/4/6] */
const KC_AIR_SPACED = { 1:[1.00,1.00,1.00,1.00,1.00], 2:[1.00,0.99,0.98,0.97,0.96], 3:[1.00,0.98,0.97,0.96,0.93] };
const KC_AIR_PER = [1,2,3,4,6];
/* 表 B.52.20 桥架内敷设（相互接触）[形式][层数][每排数量 1/2/3/4/6/9] */
const KC_TRAY = {
  tray  : {1:[1.00,0.88,0.82,0.79,0.76,0.73], 2:[1.00,0.87,0.80,0.77,0.73,0.68],
           3:[1.00,0.86,0.79,0.76,0.71,0.66], 6:[1.00,0.84,0.77,0.73,0.68,0.64]},
  ladder: {1:[1.00,0.87,0.82,0.80,0.79,0.78], 2:[1.00,0.86,0.80,0.78,0.76,0.73],
           3:[1.00,0.85,0.79,0.76,0.73,0.70], 6:[1.00,0.84,0.77,0.73,0.68,0.64]}
};
const KC_TRAY_PER = [1,2,3,4,6,9];

/* ---------------- 短路热稳定（GB 50217-2018 附录 E） ----------------
   V2.0.6 第 4 条：热稳定系数 C 不再取固定表值常数（旧版用的是 GB 50217-2007
   表 E.0.3 的「XLPE 铜芯 143 / 铝芯 94」），改为按附录 E 公式由导体与热工参数计算：

       C = √( q·J·ln( (1+α(θm−20)) / (1+α(θp−20)) ) ÷ (α·k·ρ) ) ÷ η
       Q = I²·t                  —— 短路电流热效应（A²·s）
       S ≥ 100·√Q ÷ C            —— 电缆导体最小截面（mm²）

   等价实用式（N 为该回路实际并联根数，每根分担 Ik/N）：
       S ≥ 100·Ik·√t ÷ (C·N)
   参数取值与用户《电缆选型计算（国标版）》Excel 完全一致。 */
const SC_J = 1.0;                                  /* 热功当量系数 J */
const SC_TM = 250;                                 /* 短路作用时间内导体最高允许温度 θm（XLPE）℃ */
const SC_K = 1.021;                                /* 电缆导体交流电阻与直流电阻之比值 k */
const SC_ETA = 1.0;                                /* 充填物热容校正系数 η（3~10kV 电动机馈线回路取 0.93） */
const SC_Q = {Cu:3.4, Al:2.48};                    /* 导体单位体积热容量 q  J/(cm³·℃) */
const SC_ALPHA = {Cu:0.00393, Al:0.00403};         /* 20℃ 电阻温度系数 α  1/℃ */
const SC_RHO20 = {Cu:1.72e-6, Al:2.826e-6};        /* 20℃ 电阻系数 ρ  Ω·cm²/cm */
/* 热稳定系数 C（附录 E 式）——θp 为短路前导体最高工作温度，按 θp = θH（电缆最高允许温度）取 */
function scFactor(mat, thetaP){
  const q = SC_Q[mat] || SC_Q.Cu, a = SC_ALPHA[mat] || SC_ALPHA.Cu, rho = SC_RHO20[mat] || SC_RHO20.Cu;
  const tp = (isNum2(thetaP) && thetaP > 0) ? thetaP : THETA_DEFAULT;
  const lnr = Math.log((1 + a * (SC_TM - 20)) / (1 + a * (tp - 20)));
  return Math.sqrt(q * SC_J * lnr / (a * SC_K * rho)) / SC_ETA;
}
/* 旧表值量纲（铜 143 / 铝 94）与附录 E 计算值的换算：C_附录E = 100 × C_表 */
function scFactorTab(mat, thetaP){ return scFactor(mat, thetaP) / 100; }
/* 90℃ 导体交流电阻估算 Ω·mm²/km */
const R90 = {Cu:22.6, Al:37.3};
const X_DEFAULT = {multi:0.08, single:0.11};
const THETA_DEFAULT = 90;

/* ---------------- 第二部分：工况定义 ---------------- */
/* env : air / soil —— 决定温度校正表与基础载流量列
   kbT : none / buried / duct —— 土壤热阻校正所依据的表 */
const CONDS = [
  {k:"air",  name:"空气中敷设",       env:"air",  kbT:"none",   ampCol:"air"},
  {k:"soil", name:"土壤中直埋敷设",   env:"soil", kbT:"buried", ampCol:"soil"},
  {k:"duct", name:"土壤中穿管敷设",   env:"soil", kbT:"duct",   ampCol:"duct"},
  {k:"tray", name:"穿塔筒壁桥架敷设", env:"air",  kbT:"none",   ampCol:"air"}
];
const COND_MAP = {}; CONDS.forEach(c=>COND_MAP[c.k]=c);

/* ---------------- 第三部分：默认电缆数据（模块一参数.xlsx） ---------------- */
/* [导体, 型号, 芯数, 截面, 空气中(30℃), 土壤中穿管(20℃,ρ2.5), 土壤中直埋(20℃,ρ2.5)] */
const PRESET = [
  ["Cu","ZC-YJV22",3,120,346,223,257],["Cu","ZC-YJV22",3,150,399,251,287],
  ["Cu","ZC-YJV22",3,185,456,281,324],["Cu","ZC-YJV22",3,240,538,324,375],
  ["Cu","ZC-YJV22",3,300,621,365,419],
  ["Cu","ZC-YJY23",3,120,346,223,257],["Cu","ZC-YJY23",3,150,399,251,287],
  ["Cu","ZC-YJY23",3,185,456,281,324],["Cu","ZC-YJY23",3,240,538,324,375],
  ["Cu","ZC-YJY23",3,300,621,365,419],
  ["Al","ZC-YJLV22",3,300,471,286,326],
  ["Al","ZC-YJLY23",3,300,471,286,326]
];
const NOMINAL = [25,35,50,70,95,120,150,185,240,300,400,500,630];
const MAT_LABEL = {Cu:"铜芯", Al:"铝芯"};
const U_KV = 1.14, U0 = "1.8/3kV";

/* ---------------- 第四部分：存储 ---------------- */
const LS_LIBS  = "specflow.electrical.libraries.v1";
const LS_UI    = "specflow.electrical.module.v1";

/* 各模块电缆库相互独立（模块二 / 模块三启用后使用各自电缆设置） */
let LIBS = {m1:[], m2:[], m3:[]};
let LIB = [];                                     // 当前模块的电缆库
let LIB_EDIT = [];
let CFG = {air:30, soil:20, rho:2.5};             // 载流量基准条件（固定）

/* 铜芯 / 铝芯识别：型号中含 L 即铝芯，否则铜芯 */
function matOf(type){ return String(type).indexOf("L") >= 0 ? "Al" : "Cu"; }
/* 4 芯电缆相线截面 A 与中性线截面 B 的对应关系（V1.4.3 修正版） */
const B4 = {25:16, 35:16, 50:25, 70:35, 95:50, 120:70, 150:70, 185:95, 240:120, 300:150, 400:185, 500:240, 630:300};
function descOf(core, s){
  if (core === 4) return "3×" + s + "+1×" + (B4[s] || Math.round(s/2));
  return core + "×" + s;
}
function presetLib(){
  return PRESET.map((r, i)=>{
    const nm = nameOf(r[1], r[2], r[3]);
    return {id:"p"+i, mat:matOf(r[1]), type:r[1], core:r[2], s:r[3], name:nm, use:true,
            air:r[4], duct:r[5], soil:r[6], m:"", i:"", th:"", r:"", x:"", l:"", c:""};
  });
}
function nameOf(type, core, s){ return type + "-" + U0 + " " + descOf(core, s); }
/* 电缆库排序（V2.0.9）：① 电压等级从低到高；② 同一电压等级内相同型号相邻（型号升序）；
   ③ 同一型号内按 3 芯 → 4 芯 → 单芯，各芯数内标称截面从小到大。
   打开电缆设置、添加电缆、导入 Excel 与保存时统一调用，保证显示顺序与保存顺序一致 */
const CORE_ORDER = {3:0, 4:1, 1:2};
function coreRank(c){
  const n = parseInt(c);
  if (CORE_ORDER[n] !== undefined) return CORE_ORDER[n];
  return 3 + (isFinite(n) ? n : 99);        // 其它芯数（如 2 / 5 芯）排在「单芯」之后
}
function voltRank(e){ const v = parseFloat(e && e.u); return isFinite(v) ? v : 0; }
function sortLib(arr){
  if (!Array.isArray(arr)) return arr;
  return arr.sort((a, b) =>
       voltRank(a) - voltRank(b)
    || String(a.type || "").localeCompare(String(b.type || ""), "zh")
    || coreRank(a.core) - coreRank(b.core)
    || (parseFloat(a.s) || 0) - (parseFloat(b.s) || 0)
    || String(a.name || "").localeCompare(String(b.name || ""), "zh"));
}
function loadStore(){
  LIBS = {m1:presetLib(), m2:[], m3:[]};
  try{
    const v = JSON.parse(localStorage.getItem(LS_LIBS) || "null");
    if (validLibraries(v)) LIBS = {m1:v.m1, m2:v.m2, m3:v.m3 || []};
  }catch(e){ /* 本机未启用存储时使用随附数据。 */ }
  LIB = LIBS.m1;
}
function saveStore(){
  try{ localStorage.setItem(LS_LIBS, JSON.stringify(LIBS)); return true; }catch(e){ return false; }
}

/* ---------------- 第五部分：公共函数 ---------------- */
const $ = id => document.getElementById(id);
const isNum2 = x => x !== "" && x !== null && x !== undefined && isFinite(parseFloat(x));
const fnum = x => isNum2(x) ? parseFloat(x) : null;
const num = id => parseFloat($(id).value);
const esc = s => String(s).replace(/&/g,"&amp;").replace(/"/g,"&quot;").replace(/</g,"&lt;");

/* 线性插值（超出端点取端点值） */
function interp(tbl, x){
  if (!isFinite(x)) return 1;
  const n = tbl.length;
  if (x <= tbl[0][0]) return tbl[0][1];
  if (x >= tbl[n-1][0]) return tbl[n-1][1];
  for (let i=0;i<n-1;i++){
    if (x >= tbl[i][0] && x <= tbl[i+1][0]){
      const [x0,y0] = tbl[i], [x1,y1] = tbl[i+1];
      if (x1 === x0) return y0;
      return y0 + (y1-y0)*(x-x0)/(x1-x0);
    }
  }
  return tbl[n-1][1];
}
/* 离散表按根数取"不小于 n 的最小档"（保守），返回 {v, n} */
function pickRow(tbl, n){
  if (n <= 1) return {v:1.00, n:1};
  for (const [k, vals] of tbl){ if (n <= k) return {v:vals, n:k}; }
  const last = tbl[tbl.length-1];
  return {v:last[1], n:last[0], over:true};
}
/* 每排数量 → 列索引（表列固定 1/2/3/4/[6]/[9]） */
function perIdx(per, arr){
  for (let i=0;i<arr.length;i++){ if (per <= arr[i]) return i; }
  return arr.length-1;
}

/* ---------------- 第六部分：校正系数计算 ---------------- */
/* 表 B.52.14 / B.52.15 的标准环境温度档位（℃） */
const T_STD = T_AIR.map(r => r[0]);
/* 电缆导体最高工作温度（XLPE，℃）—— 非标准温度按公式计算时使用 */
const THETA_COND = 90;

/* Kt 温度校正（修改说明 V1.4.1 第 3 条）：
   ① 标准温度（10 / 15 / 20 / 25 / 30 / 35 … 80℃）→ 查表 B.52.14（空气）/ B.52.15（土壤），
      并按用户声明的基准温度归一化；
   ② 非标准温度（如 28℃）→ 按载流量与温差平方根关系计算：
      Kt = √((θc − θa) / (θc − θb))
      其中 θc = 电缆导体最高工作温度（默认 90℃）、θa = 实际环境温度（用户输入）、
      θb = 基准环境温度（空气 30℃ / 土壤 20℃）。 */
function ktDetail(env, t, tBase){
  const tbl = (env === "air") ? T_AIR : T_SOIL;
  const isStd = T_STD.some(x => Math.abs(x - t) < 1e-9);
  if (isStd){
    const f0 = interp(tbl, tBase);
    return {v:(f0 > 0 ? interp(tbl, t) / f0 : 1), std:true, env:env, t:t, tBase:tBase, theta:THETA_COND};
  }
  const num = THETA_COND - t, den = THETA_COND - tBase;
  return {v:((den > 0 && num > 0) ? Math.sqrt(num / den) : 0), std:false, env:env, t:t, tBase:tBase, theta:THETA_COND};
}
function ktOf(env, t, tBase){ return ktDetail(env, t, tBase).v; }
/* Kb 土壤热阻校正：按用户声明的基准热阻系数归一化 */
function kbOf(kbT, rho, rhoBase){
  if (kbT === "none") return 1;
  const tbl = (kbT === "duct") ? RHO_DUCT : RHO_BURIED;
  const f0 = interp(tbl, rhoBase);
  return f0 > 0 ? interp(tbl, rho) / f0 : 1;
}
/* Kc 并联系数 */
function kcAir(M, opt){
  if (opt.manual !== null && opt.manual !== undefined && isFinite(opt.manual)) {
    return {v:opt.manual, txt:"手动指定", N:M};
  }
  let rows, per;
  if (opt.mode === "custom" && opt.rows && opt.per){
    rows = parseInt(opt.rows); per = parseInt(opt.per);
  } else {
    if (M <= 6){ rows = 1; per = M; }
    else if (M <= 8){ rows = 2; per = 4; }
    else if (M <= 12){ rows = 2; per = 6; }
    else { rows = 3; per = 6; }
  }
  per = Math.max(1, Math.min(6, per));
  const v = KC_AIR_SPACED[rows][perIdx(per, KC_AIR_PER)];
  const N = rows * Math.max(per, M);
  return {v:v, rows:rows, per:per, N:N, txt:rows + " 排 × 每排 " + per + " 根"};
}
function kcBuried(M, gapKey, manual){
  if (manual !== null && manual !== undefined && isFinite(manual)) return {v:manual, txt:"手动指定", N:M};
  const gi = Math.max(0, BURIED_GAP.findIndex(g => g[0] === gapKey));
  const r = pickRow(KC_BURIED, M);
  const v = r.v[gi];
  const gname = (BURIED_GAP[gi] || BURIED_GAP[0])[1];
  return {v:v, N:r.n, txt:(r.n === M ? "" : "按 " + r.n + " 根档取值，") + gname};
}
function kcDuct(M, gapKey, manual){
  if (manual !== null && manual !== undefined && isFinite(manual)) return {v:manual, txt:"手动指定", N:M};
  const gi = Math.max(0, DUCT_GAP.findIndex(g => g[0] === gapKey));
  const r = pickRow(KC_DUCT, M);
  const v = r.v[gi];
  const gname = (DUCT_GAP[gi] || DUCT_GAP[0])[1];
  return {v:v, N:r.n, txt:(r.n === M ? "" : "按 " + r.n + " 根档取值，") + gname};
}
function kcTray(M, form, layerSel, perSel, manual){
  if (manual !== null && manual !== undefined && isFinite(manual)) return {v:manual, txt:"手动指定", N:M};
  const t = KC_TRAY[form] || KC_TRAY.ladder;
  let layer, per;
  if (layerSel !== "auto" && perSel !== "auto"){
    layer = parseInt(layerSel); per = parseInt(perSel);
  } else {
    if (M <= 9){ layer = 1; per = M; }
    else if (M <= 12){ layer = 2; per = 6; }
    else { layer = 3; per = 6; }
  }
  layer = Math.max(1, Math.min(6, layer));
  per = Math.max(1, Math.min(9, per));
  const arr = t[layer] || t[1];
  const v = arr[perIdx(per, KC_TRAY_PER)];
  const N = layer * Math.max(per, M);
  return {v:v, layer:layer, per:per, N:N, txt:layer + " 层 × 每排 " + per + " 根"};
}
/* 土壤中直埋工况的 Kc：可按穿管表（默认，参照指引 6.3 算例）或直埋表取值 */
const SOIL_GAP2DUCT = {"0":"0","De":"0","0.125":"0","0.25":"0.25","0.5":"0.5"};
function kcSoil(M, ui){
  if (ui.soilKc !== null && ui.soilKc !== undefined && isFinite(ui.soilKc)) return {v:ui.soilKc, txt:"手动指定", N:M};
  if (ui.soilKcFrom === "duct"){
    const r = kcDuct(M, SOIL_GAP2DUCT[ui.soilGap] || "0", null);
    r.txt = (r.txt || "") + "（按穿管表取值）";
    return r;
  }
  return kcBuried(M, ui.soilGap, null);
}
/* 统一入口 */
function kcFor(condKey, M, ui){
  if (condKey === "air")  return kcAir(M, {mode:ui.airMode, rows:ui.airRows, per:ui.airPer, manual:ui.airKc});
  if (condKey === "soil") return kcSoil(M, ui);
  if (condKey === "duct") return kcDuct(M, ui.ductGap, ui.ductKc);
  if (condKey === "tray") return kcTray(M, ui.trayForm, ui.trayLayer, ui.trayPer, ui.trayKc);
  return {v:1, txt:"—", N:M};
}
function kcSource(condKey, ui){
  if (condKey === "air")  return "GB/T 16895.6 表 B.52.20（梯架有间距敷设）";
  if (condKey === "soil") return (ui.soilKcFrom === "duct")
    ? "GB/T 16895.6 表 B.52.19 A)（埋地管槽内多芯电缆，按穿管表取值）"
    : "GB/T 16895.6 表 B.52.18（直埋多回路）";
  if (condKey === "duct") return "GB/T 16895.6 表 B.52.19 A)（埋地管槽内多芯电缆）";
  if (condKey === "tray") return "GB/T 16895.6 表 B.52.20（" + (ui.trayForm === "tray" ? "有孔托盘" : "梯架") + "）";
  return "";
}

/* ---------------- 第七部分：电缆库字段取值 ---------------- */
function ampOf(e, cond){
  const c = COND_MAP[cond];
  if (!c) return null;
  const v = fnum(e[c.ampCol]);
  return (v !== null && v > 0) ? v : null;
}
function thetaOf(e){ const t = fnum(e.th); return (t && t > 0) ? t : THETA_DEFAULT; }
function rOf(e){ const v = fnum(e.r); return (v && v > 0) ? v : R90[e.mat] / e.s; }
/* V1.0.2：电抗改由「电感」计算 —— 电抗 = 2πf × 电感 ÷ 1000（f = 50 Hz），不再手填；
   电抗值仍写回 e.x，与结果区 / 导出 / 模块三共用；未填电感时退回旧值 e.x，再退回默认值 */
const CAB_W = 2 * Math.PI * 50;                    /* ω = 314.159 rad/s（50 Hz） */
function lOf(e){ const v = fnum(e.l); return (v && v > 0) ? v : null; }
function lToX(l){ const v = fnum(l); return (v && v > 0) ? v * CAB_W / 1000 : null; }
function lToXStr(l){ const x = lToX(l); return (x === null) ? "" : String(+x.toFixed(6)); }
function xDisp(e){                                  /* 电抗列显示值（不可手填） */
  const x = lToX(lOf(e));
  if (x !== null) return String(+x.toFixed(4));
  const v = fnum(e.x);
  return (v && v > 0) ? String(v) : "—";
}
function lDisp(e){                                  /* 电感列取值（缺省时由旧电抗反算，供导出用） */
  const l = lOf(e);
  if (l !== null) return String(l);
  const v = fnum(e.x);
  return (v && v > 0) ? String(+(v * 1000 / CAB_W).toFixed(4)) : "";
}
function xOut(e){ const t = xDisp(e); return (t === "—") ? "" : Number(t); }
function lOut(e){ const t = lDisp(e); return (t === "") ? "" : Number(t); }
function xOf(e){
  const x = lToX(lOf(e));
  if (x !== null) return x;
  const v = fnum(e.x);
  return (v && v > 0) ? v : X_DEFAULT[e.core === 1 ? "single" : "multi"];
}
/* 热稳定系数 C（附录 E 量纲，约 10⁴ 量级）
   V2.0.9 起电缆设置表格不再单列 C，一律按附录 E 公式自动计算。
   V1.0.2 缺陷修复：e.c 自 V1.0 起已是「电容(μF/km)」列（数值 0.0x ~ 0.5），
   不能再无条件当作旧表 C 系数；仅当明显属于旧表 C 系数（> 10，铜 ≈143 / 铝 ≈94）时
   才按 ×100 归算，否则一律按附录 E 公式计算 —— 否则录入电容后热稳定校核会判错。 */
function cOf(e){
  const v = fnum(e.c);
  if (v !== null && v > 10) return (v < 1000) ? v * 100 : v;
  return scFactor(e.mat, thetaOf(e));
}
function priceOf(e){
  const m = fnum(e.m) || 0, i2 = fnum(e.i) || 0;
  return (m + i2) > 0 ? {m:m, i:i2, total:m+i2} : null;
}

/* ---------------- 第八部分：界面 — 工况卡片 ---------------- */
function buildCondBox(){
  let html = "";
  CONDS.forEach(c=>{
    html += '<div class="cond" id="cond_'+c.k+'">'
      + '<div class="cond-hd" data-click="toggleCond" data-p0="' + esc(c.k) + '">'
      +   '<input type="checkbox" id="chk_'+c.k+'" data-click="toggleCond" data-p0="' + esc(c.k) + '" data-p1="@true">'
      +   '<span class="nm">'+c.name+'</span>'
      + '</div>'
      + '<div class="cond-bd hidden" id="bd_'+c.k+'">'+condFields(c.k)+'</div>'
      + '</div>';
  });
  $("condBox").innerHTML = html;
}
function condFields(k){
  const selAuto = (id, opts)=>'<select id="'+id+'">'+opts+'</select>';
  const kcSel = (id)=>'<select id="'+id+'"><option value="auto" selected>自动查表</option><option value="manual">手动指定</option></select>';
  const kcInp = (id)=>'<input type="number" id="'+id+'" value="1.00" min="0.1" max="1.2" step="0.001" disabled>';
  if (k === "air"){
    return ''
      + '<div class="field"><label>排列方式</label>'
      +   selAuto("airMode", '<option value="auto" selected>自动（按根数）</option><option value="custom">指定排布</option>')
      + '</div>'
      + '<div class="field"><label>排数 / 每排根数</label><div class="inline2">'
      +   '<select id="airRows" disabled><option value="1">1 排</option><option value="2">2 排</option><option value="3">3 排</option></select>'
      +   '<select id="airPer" disabled><option value="1">1 根</option><option value="2">2 根</option><option value="3">3 根</option><option value="4">4 根</option><option value="6" selected>6 根</option></select>'
      + '</div></div>'
      + '<div class="field"><label>并联系数 K<sub>c</sub></label>'+kcSel("airKcMode")+'</div>'
      + '<div class="field"><label>手动 K<sub>c</sub> 值</label>'+kcInp("airKc")+'</div>';
  }
  if (k === "soil"){
    return ''
      + '<div class="field wide"><label>电缆间距（外表皮）</label>'
      +   selAuto("soilGap", BURIED_GAP.map((g,i)=>'<option value="'+g[0]+'"'+(g[0]==="0.25"?" selected":"")+'>'+g[1]+'</option>').join(""))
      + '</div>'
      + '<div class="field"><label>并联系数取值表</label>'
      +   selAuto("soilKcFrom", '<option value="duct" selected>按土壤中穿管敷设表</option><option value="buried">按土壤中直埋敷设表</option>')
      + '</div>'
      + '<div class="field"><label>并联系数 K<sub>c</sub></label>'+kcSel("soilKcMode")+'</div>'
      + '<div class="field"><label>手动 K<sub>c</sub> 值</label>'+kcInp("soilKc")+'</div>';
  }
  if (k === "duct"){
    return ''
      + '<div class="field wide"><label>管槽间距</label>'
      +   selAuto("ductGap", DUCT_GAP.map(g=>'<option value="'+g[0]+'"'+(g[0]==="0.25"?" selected":"")+'>'+g[1]+'</option>').join(""))
      + '</div>'
      + '<div class="field"><label>并联系数 K<sub>c</sub></label>'+kcSel("ductKcMode")+'</div>'
      + '<div class="field"><label>手动 K<sub>c</sub> 值</label>'+kcInp("ductKc")+'</div>';
  }
  return ''
    + '<div class="field"><label>桥架形式</label>'
    +   selAuto("trayForm", '<option value="ladder" selected>梯级式桥架</option><option value="tray">托盘式桥架</option>')
    + '</div>'
    + '<div class="field"><label>层数 / 每排根数</label><div class="inline2">'
    +   '<select id="trayLayer"><option value="auto" selected>自动</option><option value="1">1 层</option><option value="2">2 层</option><option value="3">3 层</option><option value="6">6 层</option></select>'
    +   '<select id="trayPer"><option value="auto" selected>自动</option><option value="1">1 根</option><option value="2">2 根</option><option value="3">3 根</option><option value="4">4 根</option><option value="6">6 根</option><option value="9">9 根</option></select>'
    + '</div></div>'
    + '<div class="field"><label>并联系数 K<sub>c</sub></label>'+kcSel("trayKcMode")+'</div>'
    + '<div class="field"><label>手动 K<sub>c</sub> 值</label>'+kcInp("trayKc")+'</div>';
}
function toggleCond(k, fromChk){
  const chk = $("chk_"+k);
  if (!fromChk) chk.checked = !chk.checked;
  $("bd_"+k).classList.toggle("hidden", !chk.checked);
  $("cond_"+k).classList.toggle("on", chk.checked);
}
function initCondEvents(){
  $("airMode").addEventListener("change", function(){
    const c = this.value === "custom";
    $("airRows").disabled = !c; $("airPer").disabled = !c;
  });
  ["airKcMode","soilKcMode","ductKcMode","trayKcMode"].forEach(id=>{
    $(id).addEventListener("change", function(){
      const inp = $(id.replace("Mode",""));
      inp.disabled = this.value !== "manual";
    });
  });
  /* 敷设工况默认均不勾选，需由用户手动选择（修改说明 V1.4.1 第 2 条） */
  CONDS.forEach(c=>{ const chk = $("chk_"+c.k); chk.checked = false;
    $("bd_"+c.k).classList.add("hidden"); $("cond_"+c.k).classList.remove("on"); });
  /* 载流量基准提示 */
  updateRhoHint();
  $("rho").addEventListener("change", updateRhoHint);
}
function updateRhoHint(){
  const rho = num("rho");
  const f = interp(RHO_BURIED, rho) / interp(RHO_BURIED, CFG.rho);
  const g = interp(RHO_DUCT, rho) / interp(RHO_DUCT, CFG.rho);
  $("rhoHint").textContent = "基准 " + CFG.rho + " K·m/W；当前取值对应校正系数：直埋 "
    + f.toFixed(3) + "、穿管 " + g.toFixed(3) + "（表 B.52.16）";
}

/* ---------------- 第九部分：界面 — 模块切换 ---------------- */
const MODULES = [
  {k:"m1", name:"模块一 · 风机箱变间电缆选型", ready:true},
  {k:"m2", name:"模块二 · 高压电缆选型", ready:true},
  {k:"m3", name:"模块三 · 无功补偿计算", ready:true}
];
let curMod = "m1";
function buildModBar(){
  $("modBar").innerHTML = MODULES.map(m=>{
    const pill = m.ready ? "" : '<span class="pill">开发中</span>';
    return '<button class="' + (m.k === curMod ? "on" : "") + '" data-click="switchModule" data-p0="' + esc(m.k) + '">' + m.name + pill + '</button>';
  }).join("");
}
function switchModule(k){
  if (!MODULES.some(m=>m.k === k)) return;
  curMod = k;
  document.querySelector('[data-click="applyWx"]').hidden = k === "m3";
  MODULES.forEach(m=> $("mod_"+m.k).classList.toggle("hidden", m.k !== k));
  LIB = LIBS[k] || [];
  buildModBar();
  try{ localStorage.setItem(LS_UI, k); }catch(e){}
  try{ renderProj(); }catch(e){}          /* 报告标题随模块切换（V2.0.1） */
  try{ syncPageSize(); }catch(e){}        /* 打印纸张方向随模块切换（V2.0.1 第 5 条） */
  /* V1.0：模块三「集电线路」的电缆下拉取自电缆库中勾选「计算」的电缆，
     切回模块三时按最新电缆库重建表格，避免出现已删除 / 未勾选的旧型号 */
  if (k === "m3"){ try{ qRenderKinds(); }catch(e){} }
}

/* ---------------- 第十部分：主计算 ---------------- */
function readUI(){
  const rho = num("rho");
  const pick = (modeId, inpId)=>{
    const mode = $(modeId).value;
    const raw = $(inpId).value;
    return mode === "manual" ? (isFinite(parseFloat(raw)) ? parseFloat(raw) : null) : null;
  };
  return {
    rho: rho,
    airMode: $("airMode").value, airRows: $("airRows").value, airPer: $("airPer").value,
    airKc: pick("airKcMode","airKc"),
    soilGap: $("soilGap").value, soilKcFrom: $("soilKcFrom").value, soilKc: pick("soilKcMode","soilKc"),
    ductGap: $("ductGap").value, ductKc: pick("ductKcMode","ductKc"),
    trayForm: $("trayForm").value, trayLayer: $("trayLayer").value, trayPer: $("trayPer").value,
    trayKc: pick("trayKcMode","trayKc")
  };
}
function enabledConds(){
  return CONDS.filter(c => $("chk_"+c.k).checked).map(c => c.k);
}
function buildCtx(){
  const unit = $("punit").value;
  let P1 = num("power");
  if (unit === "MW") P1 *= 1000;
  const qty = Number($("qty").value);
  if (!Number.isSafeInteger(qty) || qty < 1) throw new Error("设备数量应为正整数。");
  const P = P1 * qty;
  const cosphi = num("cosphi");
  const tAir = num("tAir"), tSoil = num("tSoil");
  const ui = readUI();
  const conds = enabledConds();
  /* 模块一自动优选并联根数。短路热稳定与电压降校验由高压电缆模块处理。 */
  const nMode = "auto", mFix = 1;
  const ik = 0, tk = 0, L = 0, duLim = 5;

  if (!isNum2(P) || P <= 0) throw new Error("请填写有效的单台设备容量。");
  if (!(cosphi >= 0.5 && cosphi <= 1)) throw new Error("功率因数 cosφ 应在 0.5 ~ 1.0 之间。");
  if (isNum2(tAir) && tAir >= THETA_COND) throw new Error("空气环境温度应低于电缆导体最高工作温度（" + THETA_COND + "℃）。");
  if (isNum2(tSoil) && tSoil >= THETA_COND) throw new Error("土壤环境温度应低于电缆导体最高工作温度（" + THETA_COND + "℃）。");
  if (!conds.length) throw new Error("请至少勾选一个敷设工况。");
  if (!LIB.length) throw new Error("电缆库为空，请点击「⚙ 电缆设置」添加电缆或「恢复默认数据」。");
  const lib = LIB.filter(e => e.use !== false);
  if (!lib.length) throw new Error("未勾选任何参与计算的电缆，请在「⚙ 电缆设置」表格第一列勾选。");

  const Ie = P / (Math.sqrt(3) * U_KV * cosphi);
  /* 单根电缆长度（m，选填，V1.4.5 第 2 条）与地线数量（V1.4.5 第 3 条） */
  const len = num("cableLen");
  if (isNum2(len) && len < 0) throw new Error("单根电缆长度不能为负数。");
  const grdOn = !!($("grdOn") && $("grdOn").checked);
  const grdN = grdOn ? Math.max(0, parseInt($("grdN") && $("grdN").value, 10) || 0) : 0;
  return {P:P, P1:P1, qty:qty, cosphi:cosphi, Ie:Ie, ui:ui, conds:conds, lib:lib,
          nMode:nMode, mFix:mFix, tAir:tAir, tSoil:tSoil, ik:ik, tk:tk, L:L, duLim:duLim,
          len:(isNum2(len) ? len : 0), grdOn:grdOn, grdN:grdN,
          tBaseAir:CFG.air, tBaseSoil:CFG.soil, rhoBase:CFG.rho};
}
/* 计算单一工况下（电缆 e + M 根）的校正与判定 */
function evalCond(ctx, e, ck, M){
  const c = COND_MAP[ck];
  const Ib = ampOf(e, ck);
  if (Ib === null) return {ck:ck, c:c, ok:false, missing:true};
  const t = (c.env === "air") ? ctx.tAir : ctx.tSoil;
  const tBase = (c.env === "air") ? ctx.tBaseAir : ctx.tBaseSoil;
  const kd = ktDetail(c.env, t, tBase);
  const Kt = kd.v;
  const Kb = kbOf(c.kbT, ctx.ui.rho, ctx.rhoBase);
  const kc = kcFor(ck, M, ctx.ui);
  const corr = Ib * Kt * Kb * kc.v;
  const tot = corr * M;
  const ok = tot >= ctx.Ie - 1e-9;
  return {ck:ck, c:c, Ib:Ib, Kt:Kt, ktInfo:kd, Kb:Kb, Kc:kc.v, kcInfo:kc, corr:corr, tot:tot, ok:ok, t:t};
}

/* V1.0.4：综合校正系数 Kz —— 实际参与的校正系数之积（未参与的系数不计入乘式）：
   空气中敷设无土壤热阻校正（Kb 不适用），乘式只含 Kt × Kc */
function kzOf(Kt, Kb, useKb, Kc){
  const nm = [], f = [];
  let v = Kt;
  nm.push("K<sub>t</sub>"); f.push(fx(Kt, 4));
  if (useKb){ v *= Kb; nm.push("K<sub>b</sub>"); f.push(fx(Kb, 4)); }
  v *= Kc; nm.push("K<sub>c</sub>"); f.push(fx(Kc, 3));
  return { v: v, names: nm.join(" × "), expr: f.join(" × ") };
}
/* 某工况在采用 M 根（排布由 M 决定）时的最少所需根数：⌈Ie ÷ 校正后单根载流量⌉ */
function minMAt(ctx, e, ck, M){
  const r = evalCond(ctx, e, ck, M);
  if (r.missing) return null;
  return Math.max(1, Math.ceil(ctx.Ie / r.corr - 1e-9));
}
/* 某一工况下满足载流量所需的最少并联根数（单工况独立收敛，与展示口径一致：
   先找初步可行根数，再按 ⌈Ie ÷ 校正后单根载流量⌉ 收敛至根数稳定） */
function minMFor(ctx, e, ck){
  if (ampOf(e, ck) === null) return null;
  let M = null;
  for (let m=1; m<=30; m++){ if (evalCond(ctx, e, ck, m).ok){ M = m; break; } }
  if (M === null) return null;
  for (let it=0; it<30; it++){
    const m2 = minMAt(ctx, e, ck, M);
    if (m2 === null || m2 >= M) break;
    M = m2;
  }
  return M;
}
/* 方案采用根数收敛：从初步可行根数出发，按「各工况最少所需根数的最大值」迭代，
   直至根数稳定 —— 此时各工况展示的 Kc、校正后载流量、最少根数与判定完全自洽 */
function refineM(ctx, e, M0){
  let M = M0;
  for (let it=0; it<30; it++){
    const ms = ctx.conds.map(ck => minMAt(ctx, e, ck, M)).filter(v => v !== null);
    if (!ms.length) break;
    const mNew = Math.max.apply(null, ms);
    if (mNew >= M) break;
    M = mNew;
  }
  return M;
}
/* 自动查表并联系数可覆盖的最大并联根数：
   GB/T 16895.6-2014 表 B.52.18（直埋多回路）/ 表 B.52.19 A)（埋地管槽）的表格只给到 20 根，
   超出后并联系数无表可查（修改说明 V1.4.1 第 4 条） */
const AUTO_KC_MAX_M = 20;
/* 采用「手动指定」并联系数时的最大并联根数（不再受规范表格档位限制） */
const MAX_M = 60;
/* 该工况当前是否使用「手动指定」的并联系数 */
function kcManualOf(ui, ck){
  if (ck === "air")  return ui.airKc;
  if (ck === "soil") return ui.soilKc;
  if (ck === "duct") return ui.ductKc;
  if (ck === "tray") return ui.trayKc;
  return null;
}
/* 该工况在自动查表下需要的根数是否超出规范表格可查范围（>20 根） */
function isAutoKcOver(ctx, ck){
  if (kcManualOf(ctx.ui, ck) !== null) return false;         // 已手动指定 Kc，不受表格范围限制
  return !ctx.lib.some(e => ampOf(e, ck) !== null && evalCond(ctx, e, ck, AUTO_KC_MAX_M).ok);
}
/* 全部所选工况中，根数超过 20 根、自动查表无法取值的工况清单 */
function overLimitConds(ctx){
  return ctx.conds.filter(ck => isAutoKcOver(ctx, ck));
}
/* 计算一个方案（电缆 e + M 根）在全部所选工况下的校核 */
function evalPlan(ctx, e, M){
  const rows = [];
  let worst = null;
  for (const ck of ctx.conds){
    const row = evalCond(ctx, e, ck, M);
    row.minM = row.missing ? null : minMAt(ctx, e, ck, M);
    rows.push(row);
    if (!row.missing && (!worst || (row.tot / ctx.Ie) < (worst.tot / ctx.Ie))) worst = row;
  }
  const okAll = rows.length > 0 && rows.every(r => r.ok);
  const feas = okAll;
  /* 短路热稳定（GB 50217-2018 附录 E）：S ≥ 100·Ik·√t ÷ (C·M)
     ctx.ik 单位为 kA，先 ×1000 换算为 A；C 为附录 E 量纲（≈10⁴，见 scFactor） */
  let Ssc = null, okSc = true;
  if (ctx.ik > 0 && ctx.tk > 0){
    Ssc = 100 * ctx.ik * 1000 * Math.sqrt(ctx.tk) / (cOf(e) * M);
    okSc = e.s >= Ssc - 1e-9;
  }
  /* 电压降：Δu% = √3·I·L·(R·cosφ + X·sinφ)/U ×100 ，I 取每根电流 */
  let du = null, okVd = true;
  if (ctx.L > 0){
    const sinphi = Math.sqrt(Math.max(0, 1 - ctx.cosphi * ctx.cosphi));
    const Iper = ctx.Ie / M;
    du = Math.sqrt(3) * Iper * ctx.L * (rOf(e) * ctx.cosphi + xOf(e) * sinphi) / (U_KV * 1000) * 100;
    okVd = du <= ctx.duLim + 1e-9;
  }
  const price = priceOf(e);
  /* 电缆数量：单芯按 3 根一组；3 芯电缆勾选「考虑地线」时另计地线数量（V1.4.5 第 3 条）；4 芯不另计 */
  let cables = (e.core === 1) ? 3 * M : M;
  if (ctx.grdOn && e.core === 3) cables += ctx.grdN;
  /* 造价：填了单根电缆长度 → 综合单价 × 根数 × 长度（元）；未填 → 按每米造价（元/m）对比（V1.4.5 第 2 条） */
  const qtyLen = (ctx.len > 0 ? ctx.len : 1) * cables;
  const cost = price ? price.total * qtyLen : null;
  return {e:e, M:M, conds:rows, worst:worst, feasible:(feas && okSc && okVd),
          okAmp:feas, Ssc:Ssc, okSc:okSc, du:du, okVd:okVd, price:price, cost:cost, cables:cables};
}
/* 枚举全部计划 */
function enumerateAll(ctx){
  const out = [];
  const lib = ctx.lib || LIB;
  /* 「自动查表」的工况最多枚举到 20 根（规范表格上限，修改说明 V1.4.1 第 4 条）；
     只要有一个所选工况的并联系数改为「手动指定」，就不再受 20 根限制，放宽到 MAX_M */
  const anyManual = ctx.conds.some(ck => kcManualOf(ctx.ui, ck) !== null);
  const mCap = anyManual ? MAX_M : AUTO_KC_MAX_M;
  const mList = (ctx.nMode === "auto") ? Array.from({length:mCap}, (_,i)=>i+1) : [ctx.mFix];
  for (const e of lib){
    if (ctx.nMode === "auto"){
      let M0 = null;
      for (const M of mList){ if (evalPlan(ctx, e, M).feasible){ M0 = M; break; } }
      if (M0 !== null){
        const M = refineM(ctx, e, M0);   // 按各工况最少所需根数的最大值收敛
        const p = evalPlan(ctx, e, M);
        p.isMinM = true;                 // 自动模式：该电缆的最小可行根数
        out.push(p);
      }
    } else {
      for (const M of mList) out.push(evalPlan(ctx, e, M));
    }
  }
  /* 自动模式下若某电缆任何根数都不可行，补充其最大可选根数的结果用于展示 */
  if (ctx.nMode === "auto"){
    const have = new Set(out.map(p => p.e.id));
    for (const e of lib){
      if (!have.has(e.id)) out.push(evalPlan(ctx, e, mCap));
    }
  }
  return out;
}
function pickRec(all){
  const feas = all.filter(p => p.feasible);
  if (!feas.length) return {rec:null, feas:[]};
  const withCost = feas.filter(p => p.cost !== null && p.cost > 0);
  let rec, hasPrice = false;
  if (withCost.length){
    withCost.sort((a,b)=> a.cost - b.cost || a.M - b.M || a.e.s - b.e.s);
    rec = withCost[0]; hasPrice = true;
  } else {
    feas.sort((a,b)=> a.M - b.M || a.e.s - b.e.s || (a.e.mat === "Cu" ? 0 : 1) - (b.e.mat === "Cu" ? 0 : 1));
    rec = feas[0];
  }
  return {rec:rec, feas:feas, hasPrice:hasPrice};
}

/* ---------------- 第十一部分：渲染 ---------------- */
const fx = (x, n) => (x === null || x === undefined || !isFinite(x)) ? "—" : Number(x).toFixed(n === undefined ? 1 : n);
function fmtMoney(x){ return (x === null || x === undefined) ? "—" : "¥" + Number(x).toFixed(2); }
/* 完整型号规格：ZC-YJV22-1.8/3kV-3×300mm2 */
function dispName(e){ return e.name.replace(" ", "-") + "mm2"; }

function run(){
  $("errMsg").className = "msg";
  try{
    const ctx = buildCtx();
    const all = enumerateAll(ctx);
    const {rec, feas, hasPrice} = pickRec(all);
    const over = rec ? [] : overLimitConds(ctx);   // 无可行方案时，诊断是否为「根数超 20 根」
    render(ctx, all, rec, feas, hasPrice, over);
  }catch(e){
    $("result").classList.add("hidden");
    $("errMsg").className = "msg err";
    $("errMsg").textContent = e.message;
  }
}

function renderWarn(over){
  const box = $("warnMsg");
  if (!over || !over.length){ box.className = "msg warn hidden"; box.innerHTML = ""; return; }
  const names = over.map(ck => "<b>" + (COND_MAP[ck] ? COND_MAP[ck].name : ck) + "</b>").join("、");
  box.className = "msg warn";
  box.innerHTML = "⚠ <b>并联电缆数量较多：</b>" + names + " 工况所需并联根数已<b>超过 20 根</b>。"
    + "《GB/T 16895.6-2014》表 B.52.18（直埋多回路）/ 表 B.52.19 A)（埋地管槽）的并联系数最多只给到 20 根档位，"
    + "超出后并联系数已无表可查，无法自动取值。"
    + '<div class="hc">请到左侧「三、敷设工况」中，<b>仅将上述工况</b>的「并联系数」由『自动查表』改为『手动指定』并填写合理的 K<sub>c</sub> 值'
    + "（其余工况保持自动即可），再重新点击「开始选型」。若不便手动取值，也可改用更大截面电缆、增设电缆通道或降低环境温度。</div>";
}

function render(ctx, all, rec, feas, hasPrice, over){
  $("errMsg").className = "msg";
  $("initTip").classList.add("hidden");
  $("result").classList.remove("hidden");
  $("hdTip").textContent = "计算电流 Iₑ = " + fx(ctx.Ie, 1) + " A（" + fx(ctx.P, 0) + " kW / " + U_KV + " kV，cosφ=" + ctx.cosphi + "）";
  renderProj();
  renderWarn(over);

  if (!rec){
    const isOver = !!(over && over.length);
    $("recModel").textContent = isOver ? "需手动指定并联系数后重算" : "无可行方案";
    $("recN").textContent = ""; $("recCtrl").textContent = ""; $("recMat").textContent = "";
    $("recKv").innerHTML = (isOver
        ? '<span class="badge amber">并联根数超过 20 根，自动查表无法取值</span>'
          + '<div style="margin-top:6px;">请按上方提示，将'
          + over.map(ck => "「" + (COND_MAP[ck] ? COND_MAP[ck].name : ck) + "」").join("、")
          + "的并联系数改为<b>手动指定</b>后重新计算。</div>"
        : '<span class="badge amber">库内电缆在所选条件下均无法满足</span>'
          + '<div style="margin-top:6px;">建议：增大截面（或补充更大截面的电缆数据）、降低环境温度、改善土壤热阻（换土 / 铺沙）、或改用更大间距敷设。</div>');
    renderConds(ctx, null, all, over);
    $("traceWrap").innerHTML = ""; $("traceNote").textContent = isOver ? "根数超出规范可查范围，暂无校正过程（需先手动指定并联系数）。" : "无可行方案，无校正过程。";
    renderCand(ctx, all, null, hasPrice);
    renderSrc(ctx);
    return;
  }

  /* --- 推荐卡片 --- */
  const recGnd = ctx.grdOn && rec.e.core === 3;   // 3 芯电缆且考虑地线
  $("recModel").textContent = rec.M + "根" + dispName(rec.e) + "电缆并联"
    + (recGnd ? "（另计 " + ctx.grdN + " 根地线）" : "");
  $("recN").textContent = mDisp(ctx, rec.e, rec.M) + " 根" + (recGnd ? "（相线＋地线）" : "并联");
  $("recCtrl").textContent = "控制工况：" + (rec.worst ? rec.worst.c.name : "—");
  $("recMat").textContent = MAT_LABEL[rec.e.mat] || rec.e.mat;

  const kvBits = [];
  kvBits.push("<span>导体：<b>" + (MAT_LABEL[rec.e.mat] || rec.e.mat) + "</b></span>");
  kvBits.push("<span>截面：<b>" + rec.e.s + " mm²</b></span>");
  kvBits.push("<span>计算电流 Iₑ：<b>" + fx(ctx.Ie, 1) + " A</b></span>");
  kvBits.push("<span>单根校正载流量：<b>" + fx(rec.worst ? rec.worst.corr : null, 1) + " A</b>（" + (rec.worst ? rec.worst.c.name : "—") + "）</span>");
  kvBits.push("<span>" + rec.M + " 根总载流量：<b>" + fx(rec.worst ? rec.worst.tot : null, 1) + " A</b></span>");
  kvBits.push("<span>裕度：<b>" + (rec.worst ? fx((rec.worst.tot / ctx.Ie - 1) * 100, 1) : "—") + " %</b></span>");
  if (recGnd) kvBits.push("<span>地线：<b>" + ctx.grdN + " 根</b>（3 芯电缆另计，已计入经济比选）</span>");
  if (rec.price){
    kvBits.push("<span>综合单价：<b>" + fmtMoney(rec.price.total) + " /m</b>（材料 " + fmtMoney(rec.price.m) + " + 安装 " + fmtMoney(rec.price.i) + "）</span>");
    if (ctx.len > 0) kvBits.push("<span>总造价：<b>" + fmtMoney(rec.cost) + "</b>（" + rec.cables + " 根 × " + fx(ctx.len, 0) + " m × " + fmtMoney(rec.price.total) + " /m）</span>");
  }
  if (rec.du !== null) kvBits.push("<span>电压降：<b>" + fx(rec.du, 2) + " %</b></span>");
  if (rec.Ssc !== null) kvBits.push("<span>热稳定需求截面：<b>" + fx(rec.Ssc, 1) + " mm²</b></span>");
  $("recKv").innerHTML = kvBits.map(x=>"<span>" + x + "</span>").join("");

  renderConds(ctx, rec, all);
  renderTrace(ctx, rec);
  renderCand(ctx, all, rec, hasPrice);
  renderSrc(ctx);
}

/* 修改说明 V1.4.6 第 2 / 3 条：采用根数展示 —— 勾选地线且为 3 芯电缆时按
   「相线根数＋地线数量」显示（如 7+1），不求和；其余情况直接显示根数 */
function mDisp(ctx, e, M){
  return (ctx.grdOn && e.core === 3) ? (M + "+" + ctx.grdN) : String(M);
}

function renderConds(ctx, rec, all, over){
  let head = "<thead><tr><th>敷设工况</th><th>环境温度<br>(℃)</th><th>K<sub>t</sub><br>温度校正</th>"
    + "<th>K<sub>b</sub><br>热阻校正</th><th>K<sub>c</sub><br>并列校正</th><th>K<sub>z</sub><br>综合校正</th>"
    + "<th>单根基础<br>载流量 (A)</th><th>校正后单根<br>载流量 (A)</th>"
    + "<th>本工况最少<br>所需根数</th><th>采用根数<br>M</th><th>M 根总载流量<br>(A)</th><th>判定</th></tr></thead><tbody>";
  let body = "";
  if (!rec){
    /* 无推荐：区分「根数超 20 根」与「确实无满足方案」两种情况 */
    const msg = (over && over.length)
      ? '<tr><td colspan="12" style="text-align:left;color:#b45309;">'
        + over.map(ck => (COND_MAP[ck] ? COND_MAP[ck].name : ck)).join("、")
        + ' 工况所需并联根数已超过 20 根，并联系数无表可查，请将该工况的并联系数改为「手动指定」后重算。</td></tr>'
      : '<tr><td colspan="12" style="text-align:left;color:#94a3b8;">库内无满足全部工况的方案，请调整参数或补充电缆数据。</td></tr>';
    body = msg;
  } else {
    rec.conds.forEach(r=>{
      if (r.missing){
        body += '<tr class="bad"><td class="l">' + r.c.name + '</td><td colspan="11">该电缆缺少本工况的载流量数据</td></tr>';
        return;
      }
      /* 修改说明 V1.4.7 第 2 条：逐工况独立口径 —— 各工况最少根数不同则分别显示；
         「采用根数」= 本工况最少所需根数 + 地线数量（不求和），K<sub>c</sub> / 校正后载流量 /
         总载流量均按该工况最少根数自洽取值（minMFor 收敛），总载流量 = 校正后 × 最少根数 */
      let mm = minMFor(ctx, rec.e, r.ck);
      if (mm === null && r.minM !== null) mm = r.minM;   // 手动 Kc / 根数超 30 等场景退回统一口径展示
      const rr = (mm !== null) ? evalCond(ctx, rec.e, r.ck, mm) : r;
      const dispM = (mm !== null) ? mm : r.minM;
      const isWorst = rec.worst && rec.worst.ck === r.ck;
      const kz = kzOf(r.Kt, r.Kb, r.c.kbT !== "none", rr.Kc);   /* V1.0.4：综合校正系数 */
      body += '<tr class="' + (isWorst ? "ctrl" : "") + '">'
        + '<td class="l">' + r.c.name + (isWorst ? ' <span class="tag no">控制</span>' : '') + '</td>'
        + '<td>' + fx(r.t, 0) + '</td>'
        + '<td>' + fx(r.Kt, 4) + '</td>'
        + '<td>' + (r.c.kbT === "none" ? "—" : fx(r.Kb, 4)) + '</td>'
        + '<td>' + fx(rr.Kc, 3) + '</td>'
        + '<td>' + fx(kz.v, 4) + '</td>'
        + '<td>' + fx(r.Ib, 0) + '</td>'
        + '<td><b>' + fx(rr.corr, 1) + '</b></td>'
        + '<td>' + (dispM === null ? "—" : dispM) + '</td>'
        + '<td>' + (dispM === null ? "—" : mDisp(ctx, rec.e, dispM)) + '</td>'
        + '<td><b>' + fx(rr.tot, 1) + '</b></td>'
        + '<td>' + (rr.ok ? '<span class="tag ok">满足</span>' : '<span class="tag no">不足</span>') + '</td>'
        + '</tr>';
    });
  }
  $("condTable").innerHTML = head + body + "</tbody>";
  const tips = [];
  if (rec){
    tips.push("需求电流 I<sub>e</sub> = <b>" + fx(ctx.Ie, 1) + " A</b>；「本工况最少所需根数」= ⌈I<sub>e</sub> ÷ 该工况校正后单根载流量⌉（向上取整，K<sub>c</sub> 按该工况最少根数取值、自洽收敛）；「采用根数」= 本工况最少所需根数 ＋ 地线数量（<b>各工况分别显示</b>，不求和）；判定：最少根数 × 校正后单根载流量 ≥ I<sub>e</sub> 即满足。推荐方案与比选表仍按各工况最少根数的最大值统一取根数。");
    if (ctx.grdOn) tips.push("已勾选<b>考虑地线</b>：「采用根数」列 = 本工况最少所需根数（相线）＋ 地线数量 " + ctx.grdN + " 根（如 7+1、12+1，不求和，各工况分别显示）；M 根总载流量 = 该工况校正后单根载流量 × 最少根数，<b>地线不计入载流量</b>（3 芯电缆适用；4 芯 / 单芯不另计地线）。");
    rec.conds.forEach(r=>{
      if (r.missing) return;
      let mm = minMFor(ctx, rec.e, r.ck);
      if (mm === null && r.minM !== null) mm = r.minM;
      const rr = (mm !== null) ? evalCond(ctx, rec.e, r.ck, mm) : r;
      const dispM = (mm !== null) ? mm : r.minM;
      const kz = kzOf(r.Kt, r.Kb, r.c.kbT !== "none", rr.Kc);   /* V1.0.4：综合校正系数 */
      tips.push("<b>" + r.c.name + "</b>：K<sub>t</sub> " + fx(r.Kt, 4)
        + (r.ktInfo && !r.ktInfo.std ? "（非标准温度 " + fx(r.t,0) + "℃，按公式 √((" + r.ktInfo.theta + "−" + fx(r.t,0) + ")/(" + r.ktInfo.theta + "−" + ((r.c.env === "air") ? ctx.tBaseAir : ctx.tBaseSoil) + ")) 计算）" : "")
        + "，K<sub>c</sub> " + fx(rr.Kc, 3) + "（" + esc(rr.kcInfo.txt || "") + "）"
        + (r.c.kbT !== "none" ? "，K<sub>b</sub> " + fx(r.Kb, 4) : "")
        + "，综合校正 K<sub>z</sub> " + fx(kz.v, 4) + "（" + kz.names + "）"
        + " → 校正后单根 " + fx(rr.corr, 1) + " A × 本工况最少 " + dispM + " 根相线" + (ctx.grdOn && rec.e.core === 3 ? "（另加 " + ctx.grdN + " 根地线，不计载流量）" : "") + " = " + fx(rr.tot, 1) + " A"
        + (rec.M > dispM ? "（推荐方案按各工况最大值取 " + rec.M + " 根）" : ""));
    });
  }
  /* 手动指定并联系数的工况：不受规范表格档位限制 */
  const manualConds = ctx.conds.filter(ck => kcManualOf(ctx.ui, ck) !== null);
  if (manualConds.length){
    tips.push("并联系数<b>手动指定</b>：" + manualConds.map(ck => (COND_MAP[ck] ? COND_MAP[ck].name : ck)).join("、")
      + " 工况采用手动填入的 K<sub>c</sub>，不再受规范表格 20 根档位限制（最多按 " + MAX_M + " 根计算）。");
  }
  $("condNote").innerHTML = tips.join("<br>");
}

/* 修改说明 V1.4.8.3：载流量校正过程按所选敷设工况逐一分别显示 ——
   每个所选工况独立一张校正过程表（带工况小标题「（一）空气中敷设」等），
   各表按本工况自身的 Kt / Kb / Kc 与本工况最少所需根数自洽计算，
   不再只展示最严苛工况（便于逐工况追溯校核依据） */
function renderTrace(ctx, rec){
  const wrap = $("traceWrap");
  if (!rec){ wrap.innerHTML = ""; $("traceNote").textContent = "—"; return; }
  const CN = ["一","二","三","四","五","六","七","八"];
  const list = rec.conds.filter(r => !r.missing);
  if (!list.length){
    wrap.innerHTML = "";
    $("traceNote").textContent = "所选工况均缺少该电缆的载流量数据，暂无校正过程。";
    return;
  }
  const thead = "<thead><tr><th style='width:130px;'>步骤</th><th style='text-align:left;'>计算式 / 取值依据</th><th>结果</th><th class='p-hide' style='text-align:left;'>出处</th></tr></thead><tbody>";
  let html = "";
  list.forEach(function(r, idx){
    /* 与「一、各敷设工况校核」表同口径：Kc 与本工况最少所需根数自洽收敛 */
    let mm = minMFor(ctx, rec.e, r.ck);
    if (mm === null && r.minM !== null) mm = r.minM;
    const rr = (mm !== null) ? evalCond(ctx, rec.e, r.ck, mm) : r;
    const dispM = (mm !== null) ? mm : r.minM;
    const isWorst = rec.worst && rec.worst.ck === r.ck;
    const gnd = ctx.grdOn && rec.e.core === 3;
    const ktBase = (r.c.env === "air") ? ctx.tBaseAir : ctx.tBaseSoil;
    const rows = [];
    rows.push(["① 负荷电流", "I<sub>e</sub> = P / (√3 · U · cosφ) = " + fx(ctx.P, 0) + " / (1.732 × " + U_KV + " × " + ctx.cosphi + ")", fx(ctx.Ie, 1) + " A",
               "功率因数一般取 1（指引第 5 章）"]);
    rows.push(["② 单根基础载流量", "I<sub>b</sub>（" + r.c.name + "，" + fx(r.t, 0) + "℃ 基准）", fx(r.Ib, 0) + " A",
               "GB/T 16895.6 表 B52.5 / B52.12"]);
    rows.push(["③ 温度校正", "K<sub>t</sub>（" + fx(r.t, 0) + "℃）", fx(r.Kt, 4),
               (r.ktInfo && !r.ktInfo.std)
                 ? "非标准温度，按公式计算：K<sub>t</sub> = √((θ<sub>c</sub>−θ<sub>a</sub>)/(θ<sub>c</sub>−θ<sub>b</sub>)) = √((" + r.ktInfo.theta + "−" + fx(r.t,0) + ")/(" + r.ktInfo.theta + "−" + ktBase + "))（θ<sub>c</sub> 导体最高工作温度 " + r.ktInfo.theta + "℃）"
                 : "GB/T 16895.6 表 " + (r.c.env === "air" ? "B.52.14（空气，基准 " + ctx.tBaseAir + "℃）" : "B.52.15（土壤，基准 " + ctx.tBaseSoil + "℃）")]);
    rows.push(["④ 土壤热阻校正", r.c.kbT === "none" ? "不适用（空气中敷设）" : "K<sub>b</sub>（ρ = " + ctx.ui.rho + " K·m/W）",
               r.c.kbT === "none" ? "—" : fx(r.Kb, 4),
               r.c.kbT === "none" ? "—" : "GB/T 16895.6 表 B.52.16（" + (r.c.kbT === "duct" ? "埋地管槽" : "直埋") + "，基准 " + ctx.rhoBase + "）"]);
    rows.push(["⑤ 并列敷设校正", "K<sub>c</sub>（" + (dispM === null ? "—" : dispM) + " 根，" + esc((rr.kcInfo && rr.kcInfo.txt) || "") + "）", fx(rr.Kc, 3), kcSource(r.ck, ctx.ui)]);
    const kz = kzOf(r.Kt, r.Kb, r.c.kbT !== "none", rr.Kc);   /* V1.0.4：综合校正系数 */
    rows.push(["⑥ 综合校正系数", "K<sub>z</sub> = " + kz.names, fx(kz.v, 4),
               "实际参与的校正系数之积（" + kz.expr + "）"]);
    rows.push(["⑦ 校正后单根", "I<sub>xu</sub> = I<sub>b</sub> × K<sub>z</sub>",
               fx(rr.corr, 1) + " A", "（" + fx(r.Ib,0) + " × " + fx(kz.v,4) + "）"]);
    rows.push(["⑧ 并联总载流量", fx(rr.corr, 1) + " × " + (dispM === null ? "—" : dispM) + " 根" + (gnd ? "（另加 " + ctx.grdN + " 根地线，不计载流量）" : ""),
               fx(rr.tot, 1) + " A", "需求 " + fx(ctx.Ie, 1) + " A"]);
    rows.push(["⑨ 判定", "I<sub>xu</sub> × M ≥ I<sub>e</sub>（本工况最少需 " + (dispM === null ? "—" : dispM) + " 根）", (rr.ok ? "满足（裕度 " + fx((rr.tot/ctx.Ie-1)*100,1) + " %）" : "不满足"), "—"]);
    html += '<div class="trace-hd">（' + (CN[idx] || (idx + 1)) + '）' + r.c.name
      + (isWorst ? ' <span class="tag no">控制工况</span>' : '')
      + '<span class="th-sub">环境温度 ' + fx(r.t, 0) + '℃，本工况最少 ' + (dispM === null ? "—" : dispM)
      + ' 根，采用根数 ' + (dispM === null ? "—" : mDisp(ctx, rec.e, dispM)) + ' 根</span></div>';
    html += '<div class="tbl-scroll"><table>' + thead;
    rows.forEach(x=>{ html += '<tr><td class="l">' + x[0] + '</td><td class="l">' + x[1] + '</td><td><b>' + x[2] + '</b></td><td class="l p-hide" style="color:#64748b;">' + x[3] + '</td></tr>'; });
    html += "</tbody></table></div>";
  });
  wrap.innerHTML = html;
  $("traceNote").innerHTML = "校正过程按所选敷设工况<b>逐一分别列出</b>（共 " + list.length + " 个：" + list.map(r=>"<b>" + r.c.name + "</b>").join("、") + "）；"
    + "各表按本工况的 K<sub>t</sub> / K<sub>b</sub> / K<sub>c</sub> 与本工况最少所需根数自洽计算，"
    + (rec.worst ? "其中<b>" + rec.worst.c.name + "</b>为控制工况（推荐方案按各工况最少根数的最大值取 " + rec.M + " 根）。" : "")
    + "各系数的取值均可追溯至 GB/T 16895.6-2014 对应表格，符合《高低压电缆选型指引》第 5 章的选型方法。";
}

function renderCand(ctx, all, rec, hasPrice){
  let html = "<thead><tr><th>序号</th><th style='text-align:left;'>电缆型号规格</th><th>导体</th><th>截面<br>(mm²)</th>"
    + "<th>采用根数<br>M</th><th>控制工况</th><th>单根校正<br>载流量 (A)</th><th>M 根总<br>载流量 (A)</th>"
    + "<th>裕度</th><th>综合单价<br>(元/m)</th><th>" + (ctx.len > 0 ? "总造价<br>(元)" : "每米造价<br>(元/m)") + "</th><th>结论</th></tr></thead><tbody>";
  const feas = all.filter(p => p.feasible);
  const infeas = all.filter(p => !p.feasible);
  const sortFn = (a,b)=> {
    if (a.cost !== null && b.cost !== null) return a.cost - b.cost;
    if (a.cost !== null) return -1;
    if (b.cost !== null) return 1;
    return a.M - b.M || a.e.s - b.e.s;
  };
  feas.sort(sortFn);
  infeas.sort((a,b)=> a.e.s - b.e.s || a.M - b.M);
  let idx = 0;
  if (!feas.length){
    html += '<tr><td colspan="12" style="text-align:left;color:#94a3b8;">无可行方案。</td></tr>';
  }
  feas.forEach(p=>{
    idx++;
    const isRec = rec && p.e.id === rec.e.id && p.M === rec.M;
    html += '<tr class="' + (isRec ? "hit" : "") + '">'
      + '<td>' + idx + (isRec ? ' <span class="tag ok">推荐</span>' : '') + '</td>'
      + '<td class="l">' + esc(p.e.name.replace("-" + U0, "")) + '</td>'
      + '<td>' + (MAT_LABEL[p.e.mat] || p.e.mat) + '</td><td>' + p.e.s + '</td>'
      + '<td>' + mDisp(ctx, p.e, p.M) + '</td>'
      + '<td>' + (p.worst ? p.worst.c.name : "—") + '</td>'
      + '<td>' + fx(p.worst ? p.worst.corr : null, 1) + '</td>'
      + '<td><b>' + fx(p.worst ? p.worst.tot : null, 1) + '</b></td>'
      + '<td>' + (p.worst ? fx((p.worst.tot/ctx.Ie-1)*100, 1) + " %" : "—") + '</td>'
      + '<td>' + (p.price ? fmtMoney(p.price.total) : "未录入") + '</td>'
      + '<td>' + (p.cost !== null ? fmtMoney(p.cost) : "—") + '</td>'
      + '<td><span class="tag ok">可行</span></td></tr>';
  });
  const showBad = infeas.slice(0, 8);
  showBad.forEach(p=>{
    html += '<tr class="bad"><td>—</td>'
      + '<td class="l">' + esc(p.e.name.replace("-" + U0, "")) + '</td>'
      + '<td>' + (MAT_LABEL[p.e.mat] || p.e.mat) + '</td><td>' + p.e.s + '</td>'
      + '<td>' + mDisp(ctx, p.e, p.M) + '</td><td>' + (p.worst ? p.worst.c.name : "—") + '</td>'
      + '<td>' + fx(p.worst ? p.worst.corr : null, 1) + '</td>'
      + '<td>' + fx(p.worst ? p.worst.tot : null, 1) + '</td><td>—</td><td>—</td><td>—</td>'
      + '<td><span class="tag no">不可行</span></td></tr>';
  });
  if (infeas.length > showBad.length){
    html += '<tr><td colspan="12" style="color:#94a3b8;">另有 ' + (infeas.length - showBad.length) + ' 条不可行方案未列出</td></tr>';
  }
  $("candTable").innerHTML = html + "</tbody>";
  $("altTip").textContent = hasPrice ? (ctx.len > 0 ? "按总造价最低比选（单价 × 根数 × 单根长度）" : "按每米造价最低比选") : "未录价格，按根数最少 / 截面最小比选";
  const notes = [];
  if (hasPrice){
    notes.push(ctx.len > 0
      ? "已在全部满足条件的方案中按<b>总造价最低</b>推荐；总造价 = 电缆综合单价 × 电缆数量 × 单根电缆长度（" + fx(ctx.len, 0) + " m）。"
      : "已在全部满足条件的方案中按<b>每米造价最低</b>推荐；如需按总造价比选，请在左侧填写「单根电缆长度」。（未填长度时按每米造价对比）");
  } else {
    notes.push("当前<b>尚未录入电缆价格</b>，暂按「并联根数最少 → 截面最小 → 铜芯优先」比选。如需真实技术经济比选，请在「⚙ 电缆设置」中录入材料单价与安装单价。");
  }
  if (ctx.grdOn) notes.push("已勾选「考虑地线」：<b>3 芯</b>电缆方案的采用根数按（相线根数 + 地线数量 " + ctx.grdN + " 根）显示，电缆数量计入地线用于经济比选，但地线不参与载流量计算；<b>4 芯 / 单芯</b>电缆不另计地线。");
  notes.push("自动模式下每根电缆的采用根数取满足全部工况的最少并联根数；不可行方案按截面升序最多列出 8 条，便于判断差距。");
  $("candNote").innerHTML = notes.join("<br>");
}

function renderSrc(ctx){
  const bits = [];
  bits.push("<b>① 基础载流量</b>：GB/T 16895.6-2014 表 B.52.5（空气中）/ 表 B.52.12（穿管、直埋），"
    + "基准条件为空气中 " + CFG.air + "℃、土壤中 " + CFG.soil + "℃、土壤热阻系数 " + CFG.rho + " K·m/W；"
    + "模块一数据取自《模块一参数.xlsx》与《高低压电缆选型指引》表 5.1-1。");
  bits.push("<b>② 环境温度校正 K<sub>t</sub></b>：GB/T 16895.6-2014 表 B.52.14（空气中，基准 30℃）/ 表 B.52.15（土壤中，基准 20℃），"
    + "按 XLPE / EPR 绝缘列取值；当前空气 " + ctx.tAir + "℃、土壤 " + ctx.tSoil + "℃。"
    + "当输入温度不属标准档位（10 / 15 / 20 / 25 / 30 / 35 … 80℃）时，改用载流量与温差平方根关系计算："
    + "K<sub>t</sub> = √((θ<sub>c</sub> − θ<sub>a</sub>) / (θ<sub>c</sub> − θ<sub>b</sub>))，"
    + "θ<sub>c</sub> 为电缆导体最高工作温度（默认 90℃）、θ<sub>a</sub> 为实际环境温度、θ<sub>b</sub> 为基准环境温度（空气 30℃ / 土壤 20℃）。");
  bits.push("<b>③ 土壤热阻校正 K<sub>b</sub></b>：GB/T 16895.6-2014 表 B.52.16，直埋与埋地管槽各自独立成行，基准 " + ctx.rhoBase + " K·m/W；"
    + "当前热阻系数 " + ctx.ui.rho + " K·m/W。");
  bits.push("<b>④ 并列敷设校正 K<sub>c</sub></b>：土壤中直埋工况可在「并联系数取值表」中选择按<b>土壤中穿管表（表 B.52.19 A)，默认，参照《指引》6.3 算例取法）</b>或<b>土壤中直埋表（表 B.52.18）</b>取值；"
    + "土壤中穿管工况用表 B.52.19 A)、空气中及桥架用表 B.52.20。两表数值差异显著（例如 9 根、间距 0.25 m 时直埋为 0.63、穿管为 0.73），请按工程实际选择。");
  bits.push("<b>⑤ 短路热稳定</b>：按 GB 50217-2018 附录 E —— S ≥ 100·√Q ÷ (C·N)（Q = I<sub>k</sub>²·t），"
    + "C = √( q·J·ln((1+α(θ<sub>m</sub>−20))/(1+α(θ<sub>p</sub>−20))) ÷ (α·k·ρ) ) ÷ η；"
    + "θ<sub>m</sub> = " + SC_TM + "℃、θ<sub>p</sub> = θ<sub>H</sub>、k = " + SC_K + "、η = " + SC_ETA.toFixed(2)
    + "，按电缆最高允许温度 " + THETA_DEFAULT + "℃ 计算得 铜芯 C = " + fx(scFactor("Cu", THETA_DEFAULT), 2)
    + "、铝芯 C = " + fx(scFactor("Al", THETA_DEFAULT), 2) + "；未填短路电流时跳过。");
  bits.push("<b>⑥ 电压降</b>：Δu% = √3·I·L·(R·cosφ + X·sinφ) / U × 100，R 取 90℃ 交流电阻估算值（铜 22.6 / 铝 37.3 Ω·mm²/km），X 取 0.08（多芯）/ 0.11（单芯）Ω/km；未填长度或填 0 时跳过。");
  bits.push("<b>⑦ 数据差异说明</b>：土壤热阻系数 1.5 K·m/W 处，直埋校正系数按标准表 B.52.16 取 <b>1.28</b>（《模块一参数.xlsx》中记为 1.25，经核对标准原表，以 1.28 为准）；"
    + "并联系数表 B.52.19 原表自 2 根起算，《模块一参数.xlsx》仅摘录 7~20 根行，本工具已按标准原表补全小根数档位。");
  bits.push("<b>⑧ 简化与假定</b>：本模块只计算载流量控制下的截面选择；混凝土内穿管段因混凝土热阻不高于 2 K·m/W 通常不构成控制条件，未单独校验（如需可勾选并单独设置间距）；"
    + "电缆载流量与价格由用户维护，请核对来源可靠性。");
  $("srcNote").innerHTML = bits.map((x,i)=>"<div style='margin-bottom:5px;'>" + x + "</div>").join("");
}

function resetInputs(){
  if (!confirm("确定要将输入参数恢复为默认值吗？")) return;
  invalidateResult("m1");
  $("power").value = ""; $("punit").value = "kW"; $("qty").value = 1; $("cosphi").value = 1; $("volt").value = "1.14";
  $("cableLen").value = ""; $("grdOn").checked = false; $("grdN").value = 1; $("grdN").disabled = true;
  $("tAir").value = 30; $("tSoil").value = 20; $("rho").value = "2.0";
  $("airMode").value = "auto"; $("airRows").disabled = true; $("airPer").disabled = true;
  $("airKcMode").value = "auto"; $("airKc").value = "1.00"; $("airKc").disabled = true;
  $("soilGap").value = "0.25"; $("soilKcMode").value = "auto"; $("soilKc").value = "1.00"; $("soilKc").disabled = true;
  $("ductGap").value = "0.25"; $("ductKcMode").value = "auto"; $("ductKc").value = "1.00"; $("ductKc").disabled = true;
  $("trayForm").value = "ladder"; $("trayLayer").value = "auto"; $("trayPer").value = "auto";
  $("trayKcMode").value = "auto"; $("trayKc").value = "1.00"; $("trayKc").disabled = true;
  CONDS.forEach(c=>{ const chk = $("chk_"+c.k); chk.checked = false;
    $("bd_"+c.k).classList.toggle("hidden", true); $("cond_"+c.k).classList.toggle("on", false); });
  updateRhoHint();
}

/* ---------------- 第十二部分：电缆设置 ---------------- */
function openCable(){
  /* V2.0.1：模块一 / 模块二各自独立维护电缆库（LIBS.m1 / LIBS.m2），弹窗按当前模块切换皮肤 */
  CABMOD = (curMod === "m2") ? "m2" : (curMod === "m3" ? "m3" : "m1");
  /* V1.0.2：模块三与模块二共用同一电缆库（LIBS.m2），仅「参与计算」勾选与筛选各自独立 */
  LIB_EDIT = sortLib(JSON.parse(JSON.stringify((CABMOD === "m1" ? LIBS.m1 : LIBS.m2) || [])));
  fltClear();                                    // 每次打开重置筛选（显示全部电缆）
  const custom = $("addTypeCustom");
  if (custom) custom.value = "";
  applyCableSkin();
  renderCableTable();
  restoreMin("cableModal");          /* V2.0.4：打开时恢复常规态（须在下方注释与测量之前） */
  $("cableModal").classList.remove("hidden");
  /* 修改说明 V1.4.5 第 4 条：必须在模态框显示后再测量第一行表头高度——
     隐藏状态下 getBoundingClientRect() 返回 0，第二行表头会以 top:0 吸顶、
     盖住第一行的组表头（基础载流量 / 补充参数），看起来就像没冻结 */
  syncStickyHead();
  $("cableMsg").textContent = "";
}
function closeCable(){
  $("cableModal").classList.add("hidden"); updateRhoHint();
  if (curMod === "m1") runIfReady();
  /* V1.0：电缆库可能已增删 / 改勾选，重建模块三类别表格，使「集电线路」下拉立即同步 */
  try{ if (!$("mod_m3").classList.contains("hidden")) qRenderKinds(); }catch(e){}
}
/* 仅在容量已填写时才自动计算（容量留空时不应直接出结果） */
function runIfReady(){
  const p = parseFloat($("power").value);
  if (isFinite(p) && p > 0) run();
}
/* ---- 电缆设置：导体 / 芯数 / 电压等级 / 型号筛选 + 计算列批量勾选 ----
   V2.0.6 第 2 条：在「导体」「芯数」外新增「电压等级」「型号」两项筛选；
   四项下拉选项全部按已导入 / 已保存的电缆数据动态生成（不在源码里写死）。 */
const CB_CUSTOM = "__custom__";                   /* 添加栏「自定义型号」哨兵值 */
let FLT = {mat:"", core:"", volt:"", type:""};    // 当前筛选条件（空 = 全部）
function fltOn(){ return !!(FLT.mat || FLT.core || FLT.volt || FLT.type); }
/* V1.0.2 修订四：模块三的「电缆设置」与模块二完全对齐 —— 同一电缆库（LIBS.m2）
   → 同列结构 / 同列宽 / 同命名 / 同 Excel 口径；仅「参与计算」勾选（use3）与筛选独立。 */
function cabHi(){ return (CABMOD === "m2" || CABMOD === "m3"); }
/* 电压等级取值 / 显示：模块一固定 1.8/3kV，模块二 / 模块三按电缆数据中的 u 字段 */
function cbVoltVal(e){ return cabHi() ? String(e.u || "") : ""; }
function cbVoltLabel(v){
  if (!cabHi()) return "1.8/3kV";
  return H_ULABEL[String(v)] || (String(v) + " kV");
}
function fltClear(){
  FLT = {mat:"", core:"", volt:"", type:""};
  ["fltMat","fltCore","fltVolt","fltType"].forEach(id=>{ if ($(id)) $(id).value = ""; });
}
/* 当前筛选结果（筛选只影响「显示」，不改变任何电缆的参与计算状态） */
function fltRows(){
  return LIB_EDIT.filter(e => (!FLT.mat  || e.mat === FLT.mat)
    && (!FLT.core || String(e.core) === String(FLT.core))
    && (!FLT.volt || cbVoltVal(e) === String(FLT.volt))
    && (!FLT.type || String(e.type || "") === String(FLT.type)));
}
function fltRowsText(){
  const t = [];
  if (FLT.mat)  t.push("导体 " + (MAT_LABEL[FLT.mat] || FLT.mat));
  if (FLT.core) t.push(FLT.core + " 芯");
  if (FLT.volt) t.push(cbVoltLabel(FLT.volt));
  if (FLT.type) t.push("型号 " + FLT.type);
  return t.join(" + ");
}
function applyFlt(){
  FLT.mat  = $("fltMat")  ? $("fltMat").value  : "";
  FLT.core = $("fltCore") ? $("fltCore").value : "";
  FLT.volt = $("fltVolt") ? $("fltVolt").value : "";
  FLT.type = $("fltType") ? $("fltType").value : "";
  renderCableTable();
}
function clearFlt(){
  fltClear();
  renderCableTable();
  cableMsg("已清除筛选，显示全部 " + LIB_EDIT.length + " 条电缆");
}
/* 添加栏「自定义型号」：选中后显示手工输入框 */
function onAddTypeChange(){
  const box = $("addTypeCustom");
  if (!box) return;
  const on = ($("addType").value === CB_CUSTOM);
  box.classList.toggle("hidden", !on);
  if (on) try{ box.focus(); }catch(e){}
}
/* 全部选择 / 全部取消：作用于当前筛选结果（筛选外的电缆保持原状） */
function setAllVisible(on){
  const rows = fltRows();
  if (!rows.length){ cableMsg("当前筛选结果为空，无可操作的电缆", true); return; }
  rows.forEach(e => setUse(e, on));
  renderCableTable();
  cableMsg((on ? "已选择 " : "已取消 ") + rows.length + " 条"
    + (fltOn() ? "（筛选结果：" + fltRowsText() + "）" : "") + "，点击「保存」后生效");
}
/* 仅选筛选结果：勾选筛选结果内的电缆，同时取消筛选外电缆的勾选 */
function onlyVisible(){
  const rows = fltRows();
  if (!rows.length){ cableMsg("当前筛选结果为空，无可操作的电缆", true); return; }
  const ids = new Set(rows.map(e => String(e.id)));
  LIB_EDIT.forEach(e => setUse(e, ids.has(String(e.id))));
  renderCableTable();
  cableMsg("已只勾选筛选结果 " + rows.length + " 条（其余 " + (LIB_EDIT.length - rows.length) + " 条已取消），点击「保存」后生效");
}
/* 同步筛选栏 UI：四项下拉选项（按电缆数据生成）、选中态高亮、显示条数统计 */
let _fltOptsCache = "";
function syncFltUI(shown, total){
  /* —— 四项筛选的下拉选项全部由当前电缆数据生成 —— */
  const vals = {
    mat:  Array.from(new Set(LIB_EDIT.map(e => String(e.mat || "")))).filter(Boolean)
            .sort((a,b)=> (a === "Cu" ? 0 : (a === "Al" ? 1 : 9)) - (b === "Cu" ? 0 : (b === "Al" ? 1 : 9))),
    core: Array.from(new Set(LIB_EDIT.map(e => String(e.core))))
            .sort((a,b)=> (parseFloat(a)||0) - (parseFloat(b)||0)),
    volt: cabHi() ? Array.from(new Set(LIB_EDIT.map(e => cbVoltVal(e)))).filter(Boolean)
            .sort((a,b)=> (parseFloat(a)||0) - (parseFloat(b)||0)) : [""],
    type: Array.from(new Set(LIB_EDIT.map(e => String(e.type || "")))).filter(Boolean)
            .sort((a,b)=> a.localeCompare(b, "en"))
  };
  const labels = {
    mat:  v => (MAT_LABEL[v] || v),
    core: v => v + " 芯",
    volt: v => cbVoltLabel(v),
    type: v => v
  };
  const ids = {mat:"fltMat", core:"fltCore", volt:"fltVolt", type:"fltType"};
  const want = {};
  Object.keys(ids).forEach(k=>{
    want[k] = '<option value="">全部</option>'
      + vals[k].map(v => '<option value="' + esc(v) + '">' + esc(labels[k](v)) + '</option>').join("");
  });
  if (_fltOptsCache !== JSON.stringify(want) + "|" + CABMOD){
    Object.keys(ids).forEach(k=>{ const el = $(ids[k]); if (el) el.innerHTML = want[k]; });
    _fltOptsCache = JSON.stringify(want) + "|" + CABMOD;
  }
  Object.keys(ids).forEach(k=>{
    const el = $(ids[k]);
    if (!el) return;
    const cur = FLT[k];
    el.value = (cur && vals[k].indexOf(String(cur)) >= 0) ? String(cur) : "";
    if (!el.value) FLT[k] = "";
    el.classList.toggle("on", !!FLT[k]);
  });
  const cnt = $("fltCount");
  if (cnt){
    if (fltOn()){
      cnt.className = "cnt filtered";
      cnt.innerHTML = "筛选：" + esc(fltRowsText()) + " · 显示 <b>" + shown.length + "</b> / " + total + " 条";
    } else {
      cnt.className = "cnt";
      cnt.innerHTML = "显示 <b>" + shown.length + "</b> / " + total + " 条";
    }
  }
}
/* V1.0.2：模块三与模块二共用同一电缆库（改一处即同步另一处），
   但「参与计算」勾选彼此独立 —— 模块三用 use3、模块一 / 模块二用 use。 */
function useField(){ return (CABMOD === "m3") ? "use3" : "use"; }
function useOn(e){ return e[useField()] !== false; }
function setUse(e, on){ e[useField()] = !!on; }
function renderCableTable(){
  const shown = fltRows(), total = LIB_EDIT.length;
  const rows = shown;
  /* 修改说明 V1.4.5 第 4 条：组表头不用 colspan（Chromium 下 colspan 单元格的 sticky 吸顶失效），
     改为逐列 th + grp-mid 隐藏内部边框，视觉上仍为合并单元格 */
  const m2 = cabHi();   /* V1.0.2 修订四：模块三 = 模块二（同一电缆库 → 同列结构 / 同列宽） */
  /* 模块二 / 模块三：基准条件为空气中 40℃ / 土壤中 25℃ 且 ρ=1.2（GB 50217-2018 附录 C），
     载流量只分「空气中」「土壤中」两列（桥架中敷设按空气中载流量计）；
     模块三不再显示「土壤中穿管」列，列结构与列宽与模块二完全一致（修订四） */
  const ampHead = m2
    ? '<th class="grp-head">基础载流量 (A)</th><th class="grp-mid grp-end"></th>'
    : '<th class="grp-head">基础载流量 (A)</th><th class="grp-mid"></th><th class="grp-mid grp-end"></th>';
  const ampSub = m2
    ? '<th>空气中<br>(40℃)</th><th>土壤中<br>(25℃,ρ1.2)</th>'
    : '<th>空气中<br>(' + CFG.air + '℃)</th><th>土壤中穿管<br>(' + CFG.soil + '℃,ρ' + CFG.rho + ')</th>'
      + '<th>土壤中直埋<br>(' + CFG.soil + '℃,ρ' + CFG.rho + ')</th>';
  let html = '<thead><tr>'
    + '<th rowspan="2" class="idx">序号</th>'
    + '<th rowspan="2" title="勾选后参与选型计算"><div class="th-ck">'
    + '<input type="checkbox" id="ckAll" data-change="setAllVisible" data-p0="@checked" title="全选 / 取消当前筛选结果（共 ' + shown.length + ' 条）">'
    + '<span>计算</span></div></th>'
    + '<th rowspan="2" style="text-align:left;">电缆型号规格</th><th rowspan="2">导体</th><th rowspan="2">芯数</th>'
    + (m2 ? '<th rowspan="2">电压等级</th>' : '')
    + '<th rowspan="2">标称截面<br>(mm²)</th>'
    + ampHead
    + '<th rowspan="2">材料单价<br>(元/m)</th><th rowspan="2">安装单价<br>(元/m)</th><th rowspan="2">总价<br>(元/m)</th>'
    + '<th class="opt grp-head">补充参数（选填，留空自动取值）</th><th class="opt grp-mid"></th><th class="opt grp-mid"></th><th class="opt grp-mid"></th><th class="opt grp-mid grp-end"></th>'
    + '<th rowspan="2">操作</th></tr><tr>'
    + ampSub
    + '<th class="opt th-temp">最高允许<br>温度(℃)</th><th class="opt">电阻<br>(Ω/km)</th>'
    + '<th class="opt th-auto" title="电抗 = 2πf × 电感 ÷ 1000（f = 50 Hz），由「电感」列自动计算，不可手填">电抗<br>(Ω/km)</th>'
    + '<th class="opt">电感<br>(mH/km)</th><th class="opt">电容<br>(μF/km)</th>'
    + '</tr></thead><tbody>';
  if (!total){
    html += '<tr><td colspan="18"><div class="empty-tip">' + (m2
      ? (CABMOD === "m3"
        ? '模块三电缆库为空。<br>请在上方选择「型号 + 电压等级 + 芯数 + 标称截面」后点击「<b>＋ 添加</b>」，'
          + '再逐条填写基础载流量（空气中 40℃ / 土壤中 25℃、ρ1.2）与单价；<br>'
          + '也可「导出 Excel」取得模板离线填写后「导入 Excel」批量录入。'
          + '本模块与模块二共用同一电缆库，此处维护的型号与参数模块二同步可见。'
        : '模块二电缆库为空。<br>请在上方选择「型号 + 电压等级 + 芯数 + 标称截面」后点击「<b>＋ 添加</b>」，'
          + '再逐条填写基础载流量（空气中 40℃ / 土壤中 25℃、ρ1.2）与单价；<br>'
          + '也可「导出 Excel」取得模板离线填写后「导入 Excel」批量录入。本模块电缆数据与模块一相互独立。')
      : '电缆库为空。<br>请在上方选择「型号 + 电压等级 + 芯数 + 截面」后点击「<b>＋ 添加</b>」，再逐条填写载流量与单价；<br>'
        + '也可点击「恢复默认数据」载入模块一参数表，或「导出 Excel」取得模板离线填写后「导入 Excel」批量录入。')
      + '</div></td></tr>';
  } else if (!rows.length){
    html += '<tr><td colspan="18" class="empty-flt">当前筛选结果为空（<b>' + total + '</b> 条电缆被筛选条件「'
      + esc(fltRowsText()) + '」隐藏）。<br>请调整筛选条件，或点击上方「<b>清除筛选</b>」显示全部电缆。</td></tr>';
  }
  rows.forEach((e, ri)=>{
    const tot = (fnum(e.m)||0) + (fnum(e.i)||0);
    const F = (f, cls)=>'<input type="number" step="any" '+(cls?'class="'+cls+'" ':'')+'data-id="'+e.id+'" data-f="'+f+'" value="'
      + esc(e[f] ?? "") + '">';
    html += '<tr>'
      + '<td class="idx">' + (ri + 1) + '</td>'
      + '<td><input type="checkbox" class="use-chk" data-id="' + e.id + '"' + (useOn(e) ? " checked" : "") + ' title="勾选后参与选型计算"></td>'
      + '<td class="name">' + esc(e.name) + '</td>'
      + '<td>' + (MAT_LABEL[e.mat] || e.mat) + '</td><td>' + e.core + '</td>'
      + (m2 ? '<td>' + esc(H_ULABEL[e.u] || ((e.u || "") + " kV")) + '</td>' : '')
      + '<td>' + e.s + '</td>'
      + (m2 ? '<td>' + F("air") + '</td><td>' + F("soil") + '</td>'
            : '<td>' + F("air") + '</td><td>' + F("duct") + '</td><td>' + F("soil") + '</td>')
      + '<td>' + F("m") + '</td><td>' + F("i") + '</td>'
      + '<td class="tot" data-tot="' + e.id + '">' + (tot > 0 ? tot.toFixed(2) : "—") + '</td>'
      + '<td class="td-temp">' + F("th","opt") + '</td><td>' + F("r","opt") + '</td>'
      + '<td class="x-cal" data-xid="' + e.id + '">' + esc(xDisp(e)) + '</td>'
      + '<td>' + F("l","opt") + '</td><td>' + F("c","opt") + '</td>'
      + '<td class="del"><button title="删除该电缆" data-click="delCable" data-p0="' + esc(e.id) + '">✕</button></td>'
      + '</tr>';
  });
  html += "</tbody>";
  $("cableTable").innerHTML = html;
  syncFltUI(shown, total);
  syncStickyHead();
  /* 表头全选框：全选 / 半选 / 未选 */
  const ck = $("ckAll");
  if (ck){
    const used = rows.filter(useOn).length;
    ck.checked = rows.length > 0 && used === rows.length;
    ck.indeterminate = used > 0 && used < rows.length;
    ck.disabled = rows.length === 0;
  }
  $("cableTable").querySelectorAll("input.use-chk").forEach(chk=>{
    chk.addEventListener("change", ()=>{
      const e = LIB_EDIT.find(x => String(x.id) === chk.dataset.id);
      if (e) setUse(e, chk.checked);
      const ckA = $("ckAll");
      if (ckA){
        const used = rows.filter(useOn).length;
        ckA.checked = rows.length > 0 && used === rows.length;
        ckA.indeterminate = used > 0 && used < rows.length;
      }
    });
  });
  $("cableTable").querySelectorAll("input:not(.use-chk)").forEach(inp=>{
    inp.addEventListener("input", ()=>{
      const e = LIB_EDIT.find(x => String(x.id) === inp.dataset.id);
      if (!e) return;
      e[inp.dataset.f] = inp.value;
      if (inp.dataset.f === "m" || inp.dataset.f === "i"){
        const tot = (fnum(e.m)||0) + (fnum(e.i)||0);
        const cell = $("cableTable").querySelector('td[data-tot="' + e.id + '"]');
        if (cell) cell.textContent = tot > 0 ? tot.toFixed(2) : "—";
      }
      /* V1.0.2：改动电感 → 电抗自动重算并刷新只读单元格 */
      if (inp.dataset.f === "l"){
        e.x = lToXStr(inp.value);
        const cell = $("cableTable").querySelector('td.x-cal[data-xid="' + e.id + '"]');
        if (cell) cell.textContent = xDisp(e);
      }
    });
  });
}
function addCable(){
  const m2 = cabHi();   /* V1.0.2 修订四：模块三同模块二（电压等级 + 空气中 / 土壤中两列） */
  const pick = $("addType").value;
  const type = (pick === CB_CUSTOM)
    ? String(($("addTypeCustom") ? $("addTypeCustom").value : "") || "").trim()
    : pick;
  const core = parseInt($("addCore").value);
  const s = parseFloat($("addSec").value);
  if (!type){ cableMsg(pick === CB_CUSTOM ? "请输入自定义电缆型号" : "请选择电缆型号", true); return; }
  if (pick === CB_CUSTOM && !/^[A-Za-z0-9\-＋+×xX*/.／\u4e00-\u9fff]+$/.test(type)){
    cableMsg("自定义型号含非法字符，请检查（示例：ZC-YJV62）", true); return;
  }
  if (!isFinite(s) || s <= 0){ cableMsg("请选择标称截面", true); return; }
  const mat = matOf(type);                 // 型号含 L 即铝芯，否则铜芯
  const u = m2 ? String($("addVolt").value) : "";
  /* 模块二型号命名：型号-电压标识-芯数×截面（如 ZC-YJLV22-26/35kV-3×300mm²） */
  const name = m2 ? hvNameOf(type, u, core, s) : nameOf(type, core, s);
  const exist = LIB_EDIT.find(e => e.name === name);
  const entry = m2
    ? {id: exist ? exist.id : hId("c"),
       mat:mat, type:type, core:core, s:s, u:u, name:name, air:"", soil:"", m:"", i:"", th:"", r:"", x:"", l:"", c:""}
    : {id: exist ? exist.id : hId("c"),
       mat:mat, type:type, core:core, s:s, name:name, air:"", duct:"", soil:"", m:"", i:"", th:"", r:"", x:"", l:"", c:""};
  setUse(entry, true);
  if (exist){
    if (!confirm("电缆「" + name + "」已存在，是否覆盖其数据？")) return;
    Object.assign(exist, entry);
    cableMsg("已覆盖 " + name);
  } else {
    LIB_EDIT.push(entry);
    cableMsg("已添加 " + name + (!m2 && core === 4 ? "（4 芯按 3×A+1×B 录入截面）" : "") + "，请填写载流量与单价");
  }
  sortLib(LIB_EDIT);   /* V2.0.9：电压等级 → 型号 → 3 / 4 / 单芯 → 截面 */
  /* 若新电缆被当前筛选条件隐藏，自动清除筛选，避免"添加后看不见"（V1.4.2） */
  if (fltOn() && !fltRows().some(x => x.name === name)){
    fltClear();
    cableMsg("已维护 " + name + "（原筛选条件与新电缆不匹配，已自动清除筛选）");
  }
  renderCableTable();
}
function delCable(id){
  LIB_EDIT = LIB_EDIT.filter(e => String(e.id) !== String(id));
  renderCableTable();
}
function cableMsg(t, isErr){
  const el = $("cableMsg");
  el.style.color = isErr ? "#b91c1c" : "#059669";
  el.textContent = t;
  if (!isErr) setTimeout(()=>{ if (el.textContent === t) el.textContent = ""; }, 4000);
}
function saveCable(){
  sortLib(LIB_EDIT);                       /* V2.0.9：保存前统一排序 */
  const snap = JSON.parse(JSON.stringify(LIB_EDIT)).filter(e => e && e.name && isFinite(e.s));
  const key = (CABMOD === "m3") ? "m2" : CABMOD;      /* V1.0.2：模块三共用模块二电缆库 */
  LIBS[key] = snap;
  if (key === curMod) LIB = snap;
  invalidateResult(key);
  if (key === "m2") invalidateResult("m3");
  const stored = saveStore();
  updateRhoHint(); buildModBar();
  cableMsg((stored ? "已在本机保存 " : "本机存储空间不足，请另存工程。当前有 ") + snap.length + " 条电缆记录"
    + (CABMOD === "m3" ? "；模块三与模块二共用同一电缆库，参数已同步" : ""));
  renderCableTable();
}
function fnum2(v, dflt){ const n = parseFloat(v); return isFinite(n) && n > 0 ? n : dflt; }
function clearCableTab(){
  if (!LIB_EDIT.length){ cableMsg("电缆库为空", true); return; }
  if (!confirm("确定要清空全部 " + LIB_EDIT.length + " 条电缆数据吗？")) return;
  LIB_EDIT = [];
  renderCableTable();
  cableMsg("已清空（尚未保存，点击「保存」生效）");
}
function restorePreset(){
  /* 模块二无内置默认数据：高压电缆载流量与价格须按厂家核实值录入，工具不代填 */
  if (CABMOD === "m2" || CABMOD === "m3"){
    cableMsg("模块二 / 模块三无内置默认数据：请点击「⬇ 导出 Excel」取得模板，填入贵司核实的载流量与价格后「⬆ 导入 Excel」批量录入。", true);
    return;
  }
  if (!confirm("确定要恢复为模块一参数表的默认电缆数据吗？当前未保存的修改将丢失。")) return;
  LIB_EDIT = presetLib();
  renderCableTable();
  cableMsg("已载入默认数据（点击「保存」生效）");
}

/* ---------------- 第十三部分：Excel 导出 / 导入 ---------------- */
const CRC_TABLE = (()=>{
  const t = new Uint32Array(256);
  for (let n=0;n<256;n++){
    let c = n;
    for (let k=0;k<8;k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
    t[n] = c >>> 0;
  }
  return t;
})();
function crc32(u8){
  let c = 0xFFFFFFFF;
  for (let i=0;i<u8.length;i++) c = CRC_TABLE[(c ^ u8[i]) & 0xFF] ^ (c >>> 8);
  return (c ^ 0xFFFFFFFF) >>> 0;
}
function zip(files){
  const enc = new TextEncoder();
  const parts = [], central = [];
  let offset = 0;
  files.forEach(f=>{
    const nameB = enc.encode(f.name);
    const dataB = (typeof f.data === "string") ? enc.encode(f.data) : f.data;
    const crc = crc32(dataB);
    const lh = new Uint8Array(30 + nameB.length);
    const dv = new DataView(lh.buffer);
    dv.setUint32(0, 0x04034b50, true);
    dv.setUint16(4, 20, true); dv.setUint16(6, 0x0800, true); dv.setUint16(8, 0, true);
    dv.setUint16(10, 0, true); dv.setUint16(12, 0, true);
    dv.setUint32(14, crc, true); dv.setUint32(18, dataB.length, true); dv.setUint32(22, dataB.length, true);
    dv.setUint16(26, nameB.length, true); dv.setUint16(28, 0, true);
    lh.set(nameB, 30);
    parts.push(lh, dataB);
    central.push({nameB:nameB, crc:crc, size:dataB.length, offset:offset});
    offset += lh.length + dataB.length;
  });
  let cdSize = 0;
  const cdParts = [];
  central.forEach(c=>{
    const b = new Uint8Array(46 + c.nameB.length);
    const dv = new DataView(b.buffer);
    dv.setUint32(0, 0x02014b50, true);
    dv.setUint16(4, 20, true); dv.setUint16(6, 20, true); dv.setUint16(8, 0x0800, true);
    dv.setUint16(10, 0, true); dv.setUint16(12, 0, true); dv.setUint16(14, 0, true);
    dv.setUint32(16, c.crc, true); dv.setUint32(20, c.size, true); dv.setUint32(24, c.size, true);
    dv.setUint16(28, c.nameB.length, true);
    dv.setUint16(30, 0, true); dv.setUint16(32, 0, true); dv.setUint16(34, 0, true);
    dv.setUint16(36, 0, true); dv.setUint32(38, 0, true); dv.setUint32(42, c.offset, true);
    b.set(c.nameB, 46);
    cdParts.push(b); cdSize += b.length;
  });
  const eocd = new Uint8Array(22);
  const dv = new DataView(eocd.buffer);
  dv.setUint32(0, 0x06054b50, true);
  dv.setUint16(8, central.length, true); dv.setUint16(10, central.length, true);
  dv.setUint32(12, cdSize, true); dv.setUint32(16, offset, true);
  return new Blob([...parts, ...cdParts, eocd], {type:"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"});
}
function colName(n){ let s = ""; n++; while (n > 0){ const m = (n-1) % 26; s = String.fromCharCode(65+m) + s; n = Math.floor((n-1)/26); } return s; }
function xmlEsc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function xlsxCell(col, row, v){
  const ref = colName(col) + row;
  if (typeof v === "number" && isFinite(v)) return '<c r="' + ref + '"><v>' + v + '</v></c>';
  const s = (v === null || v === undefined) ? "" : String(v);
  if (s === "") return '<c r="' + ref + '"/>';
  return '<c r="' + ref + '" t="inlineStr"><is><t xml:space="preserve">' + xmlEsc(s) + '</t></is></c>';
}
/* V1.0.2 修订三：opts.cols 追加列宽（须在 sheetData 之前），
   opts.validations 追加数据验证（须在 sheetData 之后、worksheet 收尾之前） */
function buildXlsx(rows, opts){
  opts = opts || {};
  let xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  xml += '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">';
  if (opts.cols) xml += opts.cols;
  xml += "<sheetData>";
  rows.forEach((r, i)=>{
    xml += '<row r="' + (i+1) + '">';
    r.forEach((v, j)=> xml += xlsxCell(j, i+1, v));
    xml += "</row>";
  });
  xml += "</sheetData>";
  if (opts.validations) xml += opts.validations;
  xml += "</worksheet>";
  return xml;
}
const EXPORT_HEAD = ["参与计算","电缆型号规格","型号","芯数","标称截面(mm²)","导体材质",
  "空气中载流量(A)","土壤中穿管载流量(A)","土壤中直埋载流量(A)",
  "材料单价(元/m)","安装单价(元/m)","总价(元/m)",
  "最高允许温度(℃)","导体电阻(Ω/km)","电抗(Ω/km)","电感(mH/km)","电容(μF/km)"];
const EXPORT_HEAD_M2 = ["参与计算","电缆型号规格","型号","电压等级","芯数","标称截面(mm²)","导体材质",
  "空气中载流量(A)","土壤中载流量(A)",
  "材料单价(元/m)","安装单价(元/m)","总价(元/m)",
  "最高允许温度(℃)","导体电阻(Ω/km)","电抗(Ω/km)","电感(mH/km)","电容(μF/km)"];
function exportCable(){
  sortLib(LIB_EDIT);   /* V2.0.9：导出顺序与表格一致 */
  const m2 = (CABMOD === "m2" || CABMOD === "m3");   /* V1.0.2：模块三与模块二共用同一电缆库 */
  const rows = [(m2 ? EXPORT_HEAD_M2 : EXPORT_HEAD).slice()];
  LIB_EDIT.forEach(e=>{
    const m = fnum(e.m)||0, i2 = fnum(e.i)||0;
    if (m2){
      rows.push([useOn(e) ? "是" : "否", e.name, e.type, (H_ULABEL[e.u] || ((e.u || "") + " kV")),
        e.core, e.s, MAT_LABEL[e.mat] || e.mat,
        fnum(e.air)||"", fnum(e.soil)||"",
        m, i2, (m+i2) || "", fnum(e.th)||"", fnum(e.r)||"", xOut(e), lOut(e), fnum(e.c)||""]);
    } else {
      rows.push([useOn(e) ? "是" : "否", e.name, e.type, e.core, e.s, MAT_LABEL[e.mat] || e.mat,
        fnum(e.air)||"", fnum(e.duct)||"", fnum(e.soil)||"",
        m, i2, (m+i2) || "", fnum(e.th)||"", fnum(e.r)||"", xOut(e), lOut(e), fnum(e.c)||""]);
    }
  });
  const files = [
    {name:"[Content_Types].xml", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'},
    {name:"_rels/.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:"xl/workbook.xml", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="电缆设置" sheetId="1" r:id="rId1"/></sheets></workbook>'},
    {name:"xl/_rels/workbook.xml.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>'},
    {name:"xl/worksheets/sheet1.xml", data:buildXlsx(rows)}
  ];
  const blob = zip(files);
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = (CABMOD === "m2") ? "电缆设置表V1.0.4-模块二高压电缆.xlsx"
             : (CABMOD === "m3") ? "电缆设置表V1.0.4-模块三.xlsx"
             : "电缆设置表V1.0.4-模块一.xlsx";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(url), 3000);
  cableMsg("已导出 " + a.download + "，可离线填写后导入");
}
async function readXlsx(buf){
  const u8 = new Uint8Array(buf);
  const dv = new DataView(buf);
  let eocd = -1;
  for (let i = u8.length - 22; i >= 0 && i > u8.length - 66000; i--){
    if (dv.getUint32(i, true) === 0x06054b50){ eocd = i; break; }
  }
  if (eocd < 0) throw new Error("不是有效的 xlsx 文件");
  const nEntry = dv.getUint16(eocd + 10, true);
  let cd = dv.getUint32(eocd + 16, true);
  const entries = Object.create(null);
  const dec = new TextDecoder("utf-8");
  for (let i=0;i<nEntry;i++){
    if (dv.getUint32(cd, true) !== 0x02014b50) break;
    const method = dv.getUint16(cd + 10, true);
    const csize  = dv.getUint32(cd + 20, true);
    const fnLen  = dv.getUint16(cd + 28, true);
    const exLen  = dv.getUint16(cd + 30, true);
    const cmLen  = dv.getUint16(cd + 32, true);
    const lho    = dv.getUint32(cd + 42, true);
    const name   = dec.decode(u8.subarray(cd + 46, cd + 46 + fnLen));
    const lfn = dv.getUint16(lho + 26, true), lex = dv.getUint16(lho + 28, true);
    const start = lho + 30 + lfn + lex;
    entries[name] = {method:method, data:u8.subarray(start, start + csize)};
    cd += 46 + fnLen + exLen + cmLen;
  }
  async function text(name){
    const e = entries[name]; if (!e) return "";
    if (e.method === 0) return dec.decode(e.data);
    if (typeof DecompressionStream === "undefined") throw new Error("当前浏览器不支持解压 xlsx，请改用 Chrome / Edge 打开本工具");
    const ds = new DecompressionStream("deflate-raw");
    const blob = new Blob([e.data]);
    let bytes = 0;
    const limited = new TransformStream({transform(chunk, controller){
      bytes += chunk.byteLength;
      if (bytes > 32 * 1024 * 1024) throw new Error("解压后的表格过大，请拆分后导入");
      controller.enqueue(chunk);
    }});
    const out = new Response(blob.stream().pipeThrough(ds).pipeThrough(limited));
    return await out.text();
  }
  const shared = [];
  const ssXml = await text("xl/sharedStrings.xml");
  if (ssXml){
    const items = ssXml.match(/<si[\s\S]*?<\/si>|<si\/>/g) || [];
    items.forEach(si=>{
      const ts = si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || [];
      shared.push(ts.map(t=>t.replace(/<[^>]+>/g,"")).join("").replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">"));
    });
  }
  const sheetXml = await text("xl/worksheets/sheet1.xml");
  if (!sheetXml) throw new Error("未找到工作表数据");
  const rows = [];
  const rowMatches = sheetXml.match(/<row[\s\S]*?<\/row>|<row[^>]*\/>/g) || [];
  rowMatches.forEach(rm=>{
    /* V1.0.2 修订三：自闭合空单元格 <c r="D4"/> 必须优先匹配，
       否则会一路吞到后面第一个 </c>，导致该行后续列整体错位（导入时右侧列串位） */
    const cells = rm.match(/<c[^>]*\/>|<c[\s\S]*?<\/c>/g) || [];
    const arr = [];
    cells.forEach(c=>{
      const ref = (c.match(/r="([A-Z]+)(\d+)"/) || [])[1];
      const idx = ref ? colIdx(ref) : arr.length;
      const t = (c.match(/\st="([^"]+)"/) || [])[1];
      let v = "";
      if (t === "s"){
        const m = c.match(/<v>([\s\S]*?)<\/v>/); v = m ? (shared[parseInt(m[1])] || "") : "";
      } else if (t === "inlineStr"){
        const ts = c.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || [];
        v = ts.map(x=>x.replace(/<[^>]+>/g,"")).join("");
      } else {
        const m = c.match(/<v>([\s\S]*?)<\/v>/); v = m ? m[1] : "";
      }
      v = String(v).replace(/&amp;/g,"&").replace(/&lt;/g,"<").replace(/&gt;/g,">");
      arr[idx] = v;
    });
    rows.push(arr);
  });
  return rows;
}
function colIdx(letters){
  let n = 0;
  for (let i=0;i<letters.length;i++) n = n*26 + (letters.charCodeAt(i) - 64);
  return n - 1;
}
function importMap(r){
  const find = fn => r.findIndex(x => fn(String(x || "").trim()));
  const m2 = (CABMOD === "m2" || CABMOD === "m3");   /* V1.0.2：模块三与模块二共用同一电缆库 */
  return {
    use: find(x => x.indexOf("参与计算") >= 0),
    mat: find(x => x.indexOf("导体") >= 0),
    name:find(x => x.indexOf("型号规格") >= 0),
    type:find(x => x === "型号"),
    u:   find(x => x.indexOf("电压等级") >= 0),
    core:find(x => x.indexOf("芯数") >= 0),
    s:   find(x => x.indexOf("截面") >= 0),
    air: find(x => x.indexOf("空气中") >= 0),
    duct:m2 ? -1 : find(x => x.indexOf("穿管") >= 0),
    soil:m2 ? find(x => x.indexOf("土壤中") >= 0) : find(x => x.indexOf("直埋") >= 0),
    m:   find(x => x.indexOf("材料单价") >= 0),
    i:   find(x => x.indexOf("安装单价") >= 0),
    th:  find(x => x.indexOf("温度") >= 0),
    r:   find(x => x.indexOf("电阻") >= 0),
    x:   find(x => x.indexOf("电抗") >= 0),
    l:   find(x => x.indexOf("电感") >= 0),
    c:   find(x => x.indexOf("电容") >= 0)
  };
}
function bindImport(){
  const el = $("cableFile");
  if (!el) return;
  el.addEventListener("change", async function(){
    const f = this.files && this.files[0];
    if (!f) return;
    cableMsg("正在读取 " + f.name + " …");
    try{
      if (f.size > 16 * 1024 * 1024) throw new Error("请将导入表格拆分至每个文件 16 MB 以内");
      let rows;
      if (/\.csv$/i.test(f.name)){
        const txt = await f.text();
        rows = txt.split(/\r?\n/).filter(x=>x.trim()).map(line=>splitCsv(line));
      } else {
        rows = await readXlsx(await f.arrayBuffer());
      }
      let head = -1, map = null;
      for (let i=0;i<Math.min(rows.length, 10);i++){
        const r = rows[i] || [];
        const j = r.findIndex(x => String(x || "").indexOf("型号") >= 0);
        if (j >= 0){ head = i; map = importMap(r); break; }
      }
      if (head < 0 || !map || map.name < 0) throw new Error("未找到表头（需包含「电缆型号规格」列，请使用本工具导出的表格填写）");
      let n = 0, added = 0, updated = 0;
      for (let i=head+1;i<rows.length;i++){
        const r = rows[i] || [];
        const name = String(r[map.name] || "").trim();
        if (!name) continue;
        /* 型号：优先取「型号」列，其次从名称截取；导体材质按型号中是否含 L 判定（含 L 铝芯，否则铜芯） */
        const tg = ((map.type >= 0 && String(r[map.type] || "").trim())
          || name.replace(/-\d+(?:\.\d+)?(?:\/\d+(?:\.\d+)?)?kV.*$/,"").trim() || name);
        let mat = matOf(tg);
        if (map.type < 0 && map.mat >= 0){
          const mv = String(r[map.mat] || "").trim();
          if (mv.indexOf("铝") >= 0) mat = "Al";
          else if (mv.indexOf("铜") >= 0) mat = "Cu";
        }
        const use = (map.use >= 0 && String(r[map.use] || "").trim() === "否") ? false : true;
        const s = (map.s >= 0) ? parseFloat(String(r[map.s] || "").trim()) : NaN;
        let core = (map.core >= 0) ? parseInt(String(r[map.core] || "").trim()) : NaN;
        if (!(core >= 1 && core <= 5)) core = 3;
        if (!isFinite(s) || s <= 0) continue;
        /* 模块二 / 模块三：电压等级从「电压等级」列读取（如 26/35kV → 35） */
        let u = "";
        if (cabHi()){
          u = uValFromLabel(map.u >= 0 ? r[map.u] : "");
          if (!u) u = uValFromLabel(name);
          if (!u) u = String($("hVolt") ? $("hVolt").value : "35");
        }
        let e = LIB_EDIT.find(x => x.name === name);
        if (e){ e.mat = mat; setUse(e, use); updated++; }
        else {
          e = cabHi()
            ? {id:hId("c"), mat:mat, name:name,
               type:tg, core:core, s:s, u:u, air:"", soil:"", m:"", i:"", th:"", r:"", x:"", l:"", c:""}
            : {id:hId("c"), mat:mat, name:name,
               type:tg, core:core, s:s, air:"", duct:"", soil:"", m:"", i:"", th:"", r:"", x:"", l:"", c:""};
          setUse(e, use);
          LIB_EDIT.push(e); added++;
        }
        const gv = c => (c >= 0 ? String(r[c] || "").trim() : "");
        e.core = core; e.s = s;
        if (cabHi() && u) e.u = u;
        const FIELDS = (CABMOD === "m2" || CABMOD === "m3")
          ? ["air","soil","m","i","th","r","x","l","c"]
          : ["air","duct","soil","m","i","th","r","x","l","c"];
        FIELDS.forEach(k=>{
          const v2 = gv(map[k]);
          if (v2 !== "") e[k] = v2;
        });
        /* V1.0.2：旧模板只有「电抗」列 —— 反算电感，保证 电抗 = 2πf·L/1000 始终成立 */
        if (!(fnum(e.l) > 0) && fnum(e.x) > 0) e.l = String(+(fnum(e.x) * 1000 / CAB_W).toFixed(4));
        n++;
      }
      sortLib(LIB_EDIT);   /* V2.0.9：导入后按统一规则排列 */
      renderCableTable();
      cableMsg("已导入 " + n + " 条记录（新增 " + added + "、更新 " + updated + "），请点击「保存」生效");
    }catch(e){
      cableMsg("导入失败：" + e.message, true);
    }
    this.value = "";
  });
}
function splitCsv(line){
  const out = []; let cur = "", q = false;
  for (let i=0;i<line.length;i++){
    const c = line[i];
    if (q){
      if (c === '"'){ if (line[i+1] === '"'){ cur += '"'; i++; } else q = false; }
      else cur += c;
    } else {
      if (c === '"') q = true;
      else if (c === ','){ out.push(cur); cur = ""; }
      else cur += c;
    }
  }
  out.push(cur);
  return out;
}

const WX_COLS = [
  ["lat","北纬"],["lon","东经"],["alt","海拔 (m)"],["tx","极端最高 (℃)"],["tn","极端最低 (℃)"],
  ["tcl","最冷月平均 (℃)"],["th","最热月平均 (℃)"],["t14","最热月14时平均 (℃)"],["rh","最热月相对湿度 (%)"],
  ["v30","30年一遇最大风速 (m/s)"],["ts","七月0.8m深土壤温度 (℃)"],["td","年平均雷暴日数 (d/a)"]
];
function initWx(){
  const seen = [];
  WEATHER.forEach(r=>{ if (seen.indexOf(r.prov) < 0) seen.push(r.prov); });
  $("wxProv").innerHTML = seen.map(p=>'<option>'+esc(p)+'</option>').join("");
  fillWxCity();
}
function wxCities(p){
  const out = [];
  WEATHER.forEach(r=>{ if (r.prov === p && out.indexOf(r.city) < 0) out.push(r.city); });
  return out;
}
function fillWxCity(){
  $("wxCity").innerHTML = wxCities($("wxProv").value).map(c=>'<option>'+esc(c)+'</option>').join("");
  renderWx();
}
function wxFind(){
  const p = $("wxProv").value, c = $("wxCity").value;
  return WEATHER.find(r => r.prov === p && r.city === c) || null;
}
function renderWx(){
  const r = wxFind();
  const el = $("wxResult");
  if (!r){ el.innerHTML = '<div class="note">未找到该城市数据。</div>'; return; }
  const V = k => (r[k] === null || r[k] === undefined) ? "—" : r[k];
  let html = '<table><thead><tr><th style="text-align:left;">项目</th><th>数值</th><th style="text-align:left;">项目</th><th>数值</th></tr></thead><tbody>';
  for (let i=0;i<6;i++){
    const a = WX_COLS[i], b = WX_COLS[i+6];
    html += '<tr><td class="l">' + a[1] + '</td><td><b>' + V(a[0]) + '</b></td>'
          + '<td class="l">' + b[1] + '</td><td><b>' + V(b[0]) + '</b></td></tr>';
  }
  html += '</tbody></table>';
  el.innerHTML = '<div class="note" style="margin:4px 0 6px;"><b>' + esc(r.prov) + ' · ' + esc(r.city) + '</b>' +
    (r.prov === "澳门特别行政区" ? "（原表注明：数据暂缺，参见珠海）" : "") + '</div>' + html;
}
function applyWx(){
  if (curMod === "m3") return toast("请在电缆选型模块中应用环境条件。", true);
  const r = wxFind();
  if (!r) return;
  /* V2.0.1：模块二同样可用本功能，温度填入模块二的「空气 / 土壤环境温度」 */
  const m2 = (curMod === "m2");
  const airId = m2 ? "hTAir" : "tAir";
  const soilId = m2 ? "hTSoil" : "tSoil";
  const airV = (r.t14 !== null && r.t14 !== undefined) ? r.t14 : r.th;
  const bits = [];
  invalidateResult(curMod);
  if (airV !== null && airV !== undefined){ $(airId).value = airV; bits.push("空气环境温度 " + airV + "℃（最热月14时平均）"); }
  if (r.ts !== null && r.ts !== undefined){ $(soilId).value = r.ts; bits.push("土壤环境温度 " + r.ts + "℃（七月 0.8 m 深地温）"); }
  $("wxMsg").textContent = bits.length ? "已填入环境条件：" + bits.join("；") : "该城市缺少温度数据，请参照相近城市取值。";
}
function openWx(){ restoreMin("wxModal"); $("wxModal").classList.remove("hidden"); }
function closeWx(){ $("wxModal").classList.add("hidden"); }

/* ---------------- 第十三部分(附4)：查询 / 设置弹窗最小化还原（V2.0.4） ----------------
   点击标题栏「—」把弹窗收纳为右下角悬浮条（仅保留标题栏）；此时遮罩转为透明且
   pointer-events:none，鼠标可直接操作身后页面（边看计算边查表）；点击悬浮条任意处
   或「❐」按钮还原；重新打开弹窗自动恢复常规态。 */
function minSync(id){
  const m = $(id);
  if (!m) return;
  const on = m.classList.contains("mini");
  const head = m.querySelector(".modal-head");
  const btn = head ? head.querySelector(".x.min") : null;
  if (btn){ btn.textContent = on ? "❐" : "—"; btn.title = on ? "还原窗口" : "最小化为悬浮条"; }
  if (head) head.title = on ? "点击还原窗口" : "";
}
function toggleMin(id){
  const m = $(id);
  if (!m) return;
  m.classList.toggle("mini");
  minSync(id);
}
function restoreMin(id){
  const m = $(id);
  if (!m) return;
  m.classList.remove("mini");
  minSync(id);
}

/* ---------------- 第十三部分(附2)：系数查询 · 两规范分页速查（V2.0.2） ----------------
   页签一 GB/T 16895.6-2014（模块一）／页签二 GB 50217-2018（模块二）。
   表格数据全部直接引用计算引擎正在使用的常量（T_AIR / T_SOIL / RHO_* / KC_* / H_*），
   保证「查到的取值」与「算用的取值」永远同源，不存在两张皮。 */
let KC_TAB = "m1";
function openKC(){
  /* 默认展示与当前模块对应的规范页签 */
  kcSetTab((typeof curMod !== "undefined" && curMod === "m2") ? "m2" : "m1");
  restoreMin("kcModal");
  $("kcModal").classList.remove("hidden");
}
function closeKC(){ $("kcModal").classList.add("hidden"); }
function kcSetTab(k){
  KC_TAB = (k === "m2") ? "m2" : "m1";
  $("kcBody").innerHTML = (KC_TAB === "m1") ? kcHtmlM1() : kcHtmlM2();
  /* 用 classList（测试桩与浏览器均支持），避免依赖 className 赋值 */
  const t1 = $("kcTab1"), t2 = $("kcTab2");
  if (t1 && t2){
    t1.classList.remove("on"); t2.classList.remove("on");
    (KC_TAB === "m1" ? t1 : t2).classList.add("on");
  }
}
function kcTable(head, rows){
  let h = '<table class="kc-tbl"><thead><tr>';
  head.forEach(x => h += '<th>' + x + '</th>');
  h += '</tr></thead><tbody>';
  rows.forEach(r => {
    h += '<tr>';
    r.forEach((c, i) => h += '<td' + (i === 0 ? ' class="kc-lbl"' : '') + '>' + c + '</td>');
    h += '</tr>';
  });
  return h + '</tbody></table>';
}
/* ============ 页签一：GB/T 16895.6-2014（模块一 · 风机箱变间电缆选型） ============ */
function kcHtmlM1(){
  let h = "";
  h += '<div class="kc-h4">一、模块一载流量基准条件</div>'
    + '<div class="kc-note">空气基准环境温度 30 ℃；土壤基准环境温度 20 ℃；土壤热阻系数基准 2.5 K·m/W；'
    + '导体最高工作温度 θ<sub>c</sub> = ' + THETA_COND + ' ℃。下表系数均取 XLPE / EPR 绝缘列。</div>';
  h += '<div class="kc-cols">'
    + '<div><div class="kc-h4">二、表 B.52.14　空气环境温度校正系数 K<sub>t</sub>（基准 30 ℃）</div>'
    + kcTable(["环境温度 (℃)", "K<sub>t</sub>"], T_AIR.map(r => [String(r[0]), r[1].toFixed(2)]))
    + '</div>'
    + '<div><div class="kc-h4">三、表 B.52.15　土壤环境温度校正系数 K<sub>t</sub>（基准 20 ℃）</div>'
    + kcTable(["环境温度 (℃)", "K<sub>t</sub>"], T_SOIL.map(r => [String(r[0]), r[1].toFixed(2)]))
    + '</div></div>';
  h += '<div class="kc-h4">四、表 B.52.16　土壤热阻系数校正系数 K<sub>b</sub>（基准 2.5 K·m/W）</div>'
    + kcTable(["ρ (K·m/W)", "直埋电缆", "埋地管槽中电缆"],
              RHO_BURIED.map((r, i) => [String(r[0]), r[1].toFixed(2),
                (RHO_DUCT[i] ? RHO_DUCT[i][1] : 1).toFixed(2)]));
  h += '<div class="kc-h4">五、表 B.52.18　多回路直埋电缆降低系数 K<sub>c</sub></div>'
    + '<div class="kc-note">行 = 回路数，列 = 电缆间净距（取自表 B.52.2~B.52.5 中敷设方式 D2，单芯或多芯电缆）。'
    + '注：① 适于埋地深度 0.7 m、土壤热阻系数 2.5 K·m/W 的情况；② 土壤热阻系数小于 2.5 K·m/W 时校正系数一般会增加；'
    + '③ 本表用于多芯电缆与单芯电缆。</div>'
    + kcTable(["回路数"].concat(BURIED_GAP.map(g => g[1])),
              KC_BURIED.map(r => [r[0] + " 回路"].concat(r[1].map(v => v.toFixed(2)))));
  h += '<div class="kc-h4">六、表 B.52.19 A)　单路管槽内多芯电缆降低系数 K<sub>c</sub></div>'
    + '<div class="kc-note">表 B.52.2~B.52.5 中敷设方式 D1；行 = 管槽内电缆根数，列 = 管槽间距。'
    + '注：① 校正系数适用于管槽埋地深度不大于 0.8 m；② 另有 B) 非磁性单路管槽内的单芯电缆一表（本工具未使用）。'
    + '土壤中穿管敷设按本表取值，土壤中直埋若按穿管表取值亦引用本表（模块一中可切换）。</div>'
    + kcTable(["根数"].concat(DUCT_GAP.map(g => g[1])),
              KC_DUCT.map(r => [r[0] + " 根"].concat(r[1].map(v => v.toFixed(2)))));
  h += '<div class="kc-h4">七、表 B.52.20　空气中排列敷设降低系数 K<sub>c</sub></div>'
    + '<div class="kc-note">梯架（梯级式）<b>有间距</b>敷设：行 = 排数，列 = 每排根数。</div>'
    + kcTable(["排数"].concat(KC_AIR_PER.map(p => "每排 " + p + " 根")),
              Object.keys(KC_AIR_SPACED).map(k => [k + " 排"].concat(KC_AIR_SPACED[k].map(v => v.toFixed(2)))));
  h += '<div class="kc-note" style="margin-top:12px;">桥架 / 梯架内<b>相互接触</b>敷设：行 = 层数，列 = 每排根数，'
    + '分有孔托盘与梯架两表（穿塔筒壁桥架敷设按此取值）。</div>';
  [["tray", "有孔托盘"], ["ladder", "梯架"]].forEach(f => {
    const t = KC_TRAY[f[0]];
    h += '<div class="kc-h4">表 B.52.20　' + f[1] + '（相互接触）</div>'
      + kcTable(["层数"].concat(KC_TRAY_PER.map(p => "每排 " + p + " 根")),
                Object.keys(t).map(L => [L + " 层"].concat(t[L].map(v => v.toFixed(2)))));
  });
  h += '<div class="kc-h4">八、K<sub>c</sub> 自动编排规则（未手动指定时）</div>'
    + kcTable(["敷设方式", "根数 → 排 / 层 × 每排根数"], [
        ["空气中（梯架有间距）", "≤ 6 根：1 排；7 ~ 8 根：2 排 × 每排 4；9 ~ 12 根：2 排 × 每排 6；> 12 根：3 排 × 每排 6"],
        ["桥架内（相互接触）", "≤ 9 根：1 层；10 ~ 12 根：2 层 × 每排 6；> 12 根：3 层 × 每排 6"],
        ["超过 " + AUTO_KC_MAX_M + " 根", "不再自动取系数，提示手动指定 K<sub>c</sub>"]
      ]);
  h += '<div class="kc-note" style="margin-top:12px;">数据来源：GB/T 16895.6-2014 表 B.52.14 ~ 表 B.52.20。'
    + '本查询仅供核对取值，实际计算以模块一引擎为准（两者同源）。</div>';
  return h;
}
/* ============ 页签二：GB 50217-2018（模块二 · 高压电缆选型） ============ */
function kcHtmlM2(){
  let h = "";
  h += '<div class="kc-h4">一、载流量基准条件（附录 C）</div>'
    + '<div class="kc-note">模块二所用载流量数值的基准条件；实际工况与下表不同时，按附录 D 各表逐项校正。</div>'
    + kcTable(["条件项", "基准取值"], [
        ["空气中敷设的环境温度", H_BASE.air + " ℃"],
        ["土壤中敷设的环境温度", H_BASE.soil + " ℃"],
        ["土壤热阻系数 ρ", H_BASE.rho + " K·m/W"],
        ["导体最高工作温度 θ<sub>m</sub>（XLPE 绝缘）", H_THETA + " ℃"]
      ]);
  h += '<div class="kc-h4">二、表 D.0.3　不同土壤热阻系数时载流量校正系数 K<sub>b</sub>（基准 1.2）</div>'
    + kcTable(["土壤热阻系数 ρ (K·m/W)", "校正系数 K<sub>b</sub>", "土壤状态"],
              H_RHO_TBL.map((r, i) => [String(r[0]), r[1].toFixed(2),
                String(H_RHO_OPTS[i][1]).replace(/^[^（]*（/, "").replace(/）$/, "")]));
  h += '<div class="kc-h4">三、表 D.0.4　土壤中直埋多根并列敷设时载流量校正系数 K<sub>c</sub></div>'
    + '<div class="kc-note">适用于土壤中直埋、水平并列敷设；净距指相邻电缆中心距。</div>'
    + kcTable(["净距 (mm)", "1 根", "2 根", "3 根", "4 根", "5 根", "6 根"],
              Object.keys(H_KC_SOIL).map(g => [g].concat(H_KC_SOIL[g].map(v => v.toFixed(2)))));
  h += '<div class="kc-h4">四、表 D.0.5　空气中单层多根并列敷设时载流量校正系数 K<sub>c</sub></div>'
    + '<div class="kc-note">S 为电缆中心距，d 为电缆外径。</div>'
    + kcTable(["净距 S", "1 根", "2 根", "3 根", "4 根", "5 根", "6 根"],
              Object.keys(H_KC_AIR).map(g => [g].concat(H_KC_AIR[g].map(v => v.toFixed(2)))));
  h += '<div class="kc-h4">五、表 D.0.6　电缆桥架内无间距多层排列时载流量校正系数 K<sub>c</sub></div>'
    + '<div class="kc-note">桥架中敷设时，原始载流量按<b>空气中</b>载流量取值，再乘本表系数。</div>'
    + kcTable(["桥架型式（无间距叠置）", "1 层", "2 层", "3 层", "4 层"],
              [["梯架"].concat(H_KC_TRAY.ladder.map(v => v.toFixed(2))),
               ["托盘"].concat(H_KC_TRAY.tray.map(v => v.toFixed(2)))]);
  h += '<div class="kc-h4">六、热稳定校验参数与 C 值（附录 E）</div>'
    + '<div class="kc-note">按 GB 50217-2018 附录 E 计算热稳定系数 C：'
    + 'C = √( q·J·ln( (1+α(θ<sub>m</sub>−20)) ÷ (1+α(θ<sub>p</sub>−20)) ) ÷ (α·k·ρ) ) ÷ η；'
    + '导体最小截面 S ≥ 100·√Q ÷ C，Q = I<sub>k</sub>²·t（I<sub>k</sub> 为三相短路电流周期分量起始有效值）。</div>'
    + kcTable(["参数", "铜芯", "铝芯", "说明"], [
        ["单位体积热容量 q (J/cm³·℃)", SC_Q.Cu, SC_Q.Al, "附录 E 表值"],
        ["20℃ 电阻温度系数 α (1/℃)", SC_ALPHA.Cu, SC_ALPHA.Al, "附录 E 表值"],
        ["20℃ 电阻系数 ρ (Ω·cm²/cm)", "1.72×10⁻⁶", "2.826×10⁻⁶", "附录 E 表值"],
        ["热功当量系数 J", SC_J.toFixed(1), SC_J.toFixed(1), "取 1.0"],
        ["短路时导体最高允许温度 θ<sub>m</sub> (℃)", SC_TM, SC_TM, "XLPE 绝缘"],
        ["短路前导体最高工作温度 θ<sub>p</sub> (℃)", THETA_DEFAULT + "（= θ<sub>H</sub>）", THETA_DEFAULT + "（= θ<sub>H</sub>）",
         "按各电缆「补充参数 · 最高允许温度」取值"],
        ["交流 / 直流电阻比 k", SC_K, SC_K, "附录 E 表值"],
        ["充填物热容校正 η", SC_ETA.toFixed(2), SC_ETA.toFixed(2), "3~10kV 电动机馈线回路取 0.93"],
        ["热稳定系数 C（θ<sub>p</sub> = " + THETA_DEFAULT + "℃）",
         fx(scFactor("Cu", THETA_DEFAULT), 2), fx(scFactor("Al", THETA_DEFAULT), 2),
         "按上式代入计算；对应旧表值量纲 铜 " + fx(scFactorTab("Cu", THETA_DEFAULT), 2)
         + " / 铝 " + fx(scFactorTab("Al", THETA_DEFAULT), 2)]
      ]);
  h += '<div class="kc-h4">七、电压降与补充参数</div>'
    + kcTable(["参数", "取值", "说明"], [
        ["电压降允许值", "通用参数可输入；留空按 35 kV 及以上 " + H_DULIM_HI + "%　20 kV 及以下 " + H_DULIM_LO + "%",
         "Δu% = √3·(I/N)·L·(R·cosφ + X·sinφ) / U × 100（L 换算 km、U 换算 V），超出判为不满足"],
        ["导体 90 ℃ 交流电阻估算 R", "铜 " + R90.Cu + " ／ 铝 " + R90.Al + " Ω·mm²/km",
         "按截面换算；可在电缆设置「补充参数」中录入实测值替代"],
        ["电抗默认值 X", "多芯 " + X_DEFAULT.multi + " ／ 单芯 " + X_DEFAULT.single + " Ω/km",
         "未录入实测值时使用"]
      ]);
  h += '<div class="kc-note" style="margin-top:12px;">数据来源：GB 50217-2018《电力工程电缆设计标准》附录 D。'
    + '本查询仅供核对取值，实际计算以模块二引擎为准（两者同源）。</div>';
  return h;
}

/* ---------------- 第十四部分：工程名称 / 保存工程参数 / 冻结表头（修改说明 V1.4.4） ---------------- */
const APP_VER = "V1.0.4";
/* 轻提示 */
let toastTimer = null;
function toast(msg, isErr){
  const el = $("toast");
  if (!el) return;
  el.className = "toast" + (isErr ? " err" : "");
  el.textContent = msg;
  el.classList.remove("hidden");
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>{ el.classList.add("hidden"); }, isErr ? 7000 : 9000);
}

/* ---- 工程名称（修改说明 V1.4.4 第 2 条） ---- */
function projName(){ const el = $("projName"); return el ? String(el.value || "").trim() : ""; }
function renderProj(){
  const m2 = (curMod === "m2");
  const m3 = (curMod === "m3");
  /* 模块二使用本模块的「工程名称」输入框（#hProjName），模块一沿用 #projName，
     模块三使用 #qProjName（结果区工程名称行取 #qProjLine） */
  const v = activeProjName();
  const line = m3 ? $("qProjLine") : $("projLine");
  if (line && !m2){
    line.innerHTML = v ? "工程名称：<b>" + esc(v) + "</b>" : "";
    line.classList.toggle("hidden", !v);
  }
  /* 报告标题：项目名称（大字）与报告名称分行显示，仅打印可见
     （V2.0.1 第 37 段：模块二报告标题为「高压电缆选型报告」） */
  const sub = activeReportSub();
  const pt = $("printTitle");
  if (pt){
    pt.innerHTML = v
      ? ('<div class="t-proj">' + esc(v) + '</div><div class="t-sub">' + sub + '</div>')
      : '<div class="t-sub">' + sub + '</div>';
  }
}

/* ---- 打印报告（修改说明 V1.4.8.2）----
   思路：@page 边距归零屏蔽浏览器自带页眉页脚（顶部时间+文件名、底部 file 路径），
   页边距（上20/右20/下25/左20mm）改由页盒 .pg 内部 padding 提供；分页由 buildPagedReport() 完成——
   把整篇混合内容（文字段落 + 表格行）逐块装填进与打印完全同尺寸的页盒 .pg 中，
   每次装填后做真实溢出检测（scrollHeight vs clientHeight），放不下就顺延到下一页页盒；
   页码是页盒底部 flex 固定的页脚（正中间），flex 布局使每页正文高度天然扣除页码行高。
   与旧方案的本质区别：不再「屏幕测高 × 补偿比 RATIO + 安全余量 SLACK」估算打印高度，
   而是在与打印完全同宽、同排版规则的页盒里做真实溢出判断，估算误差为零。 ---- */
const MM_PX = 96 / 25.4;                       /* 1mm 对应 CSS 像素 */
const PG_SHEET_W = 210;                        /* A4 纸宽 mm */
const PG_SHEET_H = 297;                        /* A4 纸高 mm */
const PG_MARGIN = [20, 20, 25, 20];            /* 页边距：上 右 下 左（mm），由 .pg 内部 padding 实现 */
/* V2.0.1 第 5 条：打印纸张方向随模块切换 —— 模块一 A4 纵向，模块二 A4 横向
   （页边距与页脚页码设置保持 V1.4.8.2 不变；纸张尺寸换算后页盒内容区宽度自动变宽） */
function pgSheet(){
  const land = (curMod === "m2");
  return {w: land ? PG_SHEET_H : PG_SHEET_W,
          h: land ? PG_SHEET_W : PG_SHEET_H,
          land: land};
}
/* 把 @page 方向规则注入到文档末尾：同选择器下后声明胜出，
   覆盖样式表内置的 @page{size:A4 portrait; margin:0;} */
function pageSizeStyleEl(){
  let el = document.getElementById("pageSizeStyle");
  if (!el){
    el = document.createElement("style");
    el.id = "pageSizeStyle";
    document.head.appendChild(el);
  }
  return el;
}
function syncPageSize(){
  /* V2.0.5 第 5 条：纸张方向必须与「页盒几何」一起持久化。
     原先只改 @page 方向，页盒高度仍沿用样式表里按纵向写死的 296.5mm ——
     横向打印时纸张只有 210mm 高，页盒比纸张高出 86mm，每个页盒被浏览器拆成 2 页
     （内容被截断、每页只剩半页），表现为页码与实际页数对不上、报告中段出现大片空白。
     这里把当前方向的整纸宽（body）与页盒高（整纸高 − 0.5mm 圆整余量）写入打印规则，
     与屏幕装填测量环境完全一致（模块一仍为 210×296.5mm，模块二为 297×209.5mm）。 */
  const s = pgSheet();
  pageSizeStyleEl().textContent =
    "@page{size:A4 " + (s.land ? "landscape" : "portrait") + "; margin:0;}\n"
    + "@media print{\n"
    + "  body{width:" + s.w + "mm !important;}\n"
    + "  .pg{height:" + (s.h - 0.5).toFixed(1) + "mm !important;}\n"
    + "}\n";
}
function printReport(){
  if ($(activeResultId()).classList.contains("hidden")){
    toast("请先完成当前模块的计算，再打印报告。", true);
    return;
  }
  try{ renderProj(); }catch(e){}          /* 保证报告标题与当前模块一致（V2.0.1） */
  try{ syncPageSize(); }catch(e){}        /* 打印纸张方向随模块切换（V2.0.1 第 5 条） */
  try{ buildPagedReport(); }catch(e){
    cleanupPagedReport();
    toast("报告排版失败，请检查结果和表格。", true);
    return;
  }
  /* V1.4.8.2：@page margin:0 已让浏览器在任何勾选状态下都不输出自带页眉页脚
     （顶部时间+网页文件名、底部本地 file 文件路径），页码由页盒自行渲染在底部正中间；
     文档标题置空作为双保险，打印后恢复 */
  document.title = "";
  setTimeout(function(){ window.print(); }, 50);
}
function printCssText(){
  /* 从样式表提取 @media print 内的全部规则文本（含 @page，注入屏幕文档时被忽略）。
     用途：打印前注入到屏幕文档，让页盒装填测量环境与打印版式完全一致 */
  let out = "";
  for (const sheet of document.styleSheets){
    let rules; try{ rules = sheet.cssRules; }catch(e){ continue; }
    for (const r of rules){
      if (r.media && r.media.mediaText && r.media.mediaText.indexOf("print") >= 0){
        for (const ir of r.cssRules) out += ir.cssText + "\n";
      }
    }
  }
  return out;
}
/* 清理上次打印生成的页盒，并恢复文档标题 */
function cleanupPagedReport(){
  const old = document.getElementById("printRoot");
  if (old && old.parentNode) old.parentNode.removeChild(old);
  if (document.title === "") document.title = "电气计算助手 · SpecFlow";
}
window.addEventListener("afterprint", cleanupPagedReport);

function buildPagedReport(){
  cleanupPagedReport();
  /* V2.0.1：按当前模块取结果容器（模块一 #result / 模块二 #hResult） */
  const result = $(activeResultId());
  const title = $("printTitle");
  if (!result || result.classList.contains("hidden")) return;

  /* 注入打印规则到屏幕文档：页盒装填环境 = 打印版式（宽度强制为 A4 内容宽）。
     同步执行不产生可见重绘；装填完成后立即移除，屏幕恢复原样 */
  /* V2.0.1 第 5 条：页盒尺寸按当前模块的纸张方向取值（模块二横向：
     297mm × 210mm），屏上测量环境与实际打印纸张完全一致 */
  const sheet = pgSheet();
  const sheetW = sheet.w * MM_PX;
  const st = document.createElement("style");
  st.textContent = printCssText()
    + "\nbody{width:" + sheetW.toFixed(1) + "px !important; margin:0 !important; padding:0 !important;}"
    + "\n.wrap{max-width:none !important; width:auto !important;}"
    + "\n.pg{height:" + (sheet.h - 0.5).toFixed(1) + "mm !important;}";
  document.head.appendChild(st);

  /* 采集排版条目（与打印顺序一致）：文字块整体、表格逐行（允许同一表格跨页续排）。
     V1.4.8.3：校正过程区为「多个分表 ＋ 小标题」的嵌套结构，须递归展开 ——
     否则只有首个分表会被装填，其余分表在打印报告中丢失 */
  const items = [];
  if (title && title.textContent.trim()){
    items.push({kind:"title", el:title});
  }
  const walk = function(parent){
    Array.prototype.forEach.call(parent.children, function(el){
      if (el.classList.contains("hidden")) return;
      const tbls = (el.tagName === "TABLE") ? [el]
                 : Array.prototype.slice.call(el.querySelectorAll("table"));
      if (!tbls.length){ items.push({kind:"block", el:el}); return; }
      /* 单一表格容器（.tbl-scroll 只包一张表）：按表处理 */
      if (tbls.length === 1 && (el.tagName === "TABLE"
          || (el.children.length === 1 && el.children[0].tagName === "TABLE"))){
        const tbl = tbls[0];
        items.push({kind:"tblOpen", wrap:el, table:tbl});
        const tbody = tbl.tBodies.length ? tbl.tBodies[0] : tbl;
        Array.prototype.forEach.call(tbody.children, function(tr){ items.push({kind:"row", tr:tr, table:tbl}); });
        items.push({kind:"tblClose"});
        return;
      }
      walk(el);   /* 多表 / 混合结构（如校正过程分表区）：递归展开后再逐项装填 */
    });
  };
  walk(result);
  if (!items.length){ st.remove(); return; }

  /* 页盒容器（屏幕 display:none，打印时由 @media print 规则显示） */
  const root = document.createElement("div");
  root.id = "printRoot";
  document.body.appendChild(root);

  let pg = null, pgBody = null, pgFoot = null;
  let curWrap = null, curTable = null, curTbody = null;
  const overflow = function(){
    return pgBody.scrollHeight > pgBody.clientHeight + 0.5;
  };
  const newPage = function(){
    pg = document.createElement("div"); pg.className = "pg";
    pgBody = document.createElement("div"); pgBody.className = "pg-body";
    pgFoot = document.createElement("div"); pgFoot.className = "pg-foot";
    pgFoot.textContent = "\u2026";   /* 页码在装填结束后统一回填 */
    pg.appendChild(pgBody); pg.appendChild(pgFoot);
    root.appendChild(pg);
    curWrap = curTable = curTbody = null;
  };
  /* 表格续段：按需在页盒里重建「外层容器 + 表骨架 + 表头」，样式与原表一致 */
  const openTable = function(srcTable, srcWrap){
    curWrap = srcWrap.cloneNode(false);
    curTable = srcTable.cloneNode(false);
    Array.prototype.forEach.call(srcTable.children, function(ch){
      if (ch.tagName === "TBODY") return;
      curTable.appendChild(ch.cloneNode(true));      /* thead / colgroup */
    });
    curTbody = document.createElement("tbody");
    curTable.appendChild(curTbody);
    curWrap.appendChild(curTable);
    pgBody.appendChild(curWrap);
  };
  const closeTable = function(){ curWrap = curTable = curTbody = null; };

  newPage();
  for (let i = 0; i < items.length;){
    const it = items[i];
    if (it.kind === "tblOpen"){ i++; continue; }     /* 惰性：遇到首行才实际建表 */
    if (it.kind === "tblClose"){ closeTable(); i++; continue; }
    if (it.kind === "title" || it.kind === "block"){
      closeTable();
      const node = it.el.cloneNode(true);
      if (it.kind === "title"){
        node.removeAttribute("id");          /* 避免与原元素 id 重复被 #printTitle 隐藏规则命中 */
        node.classList.remove("print-only"); /* 页盒内直接显示，不需要 print-only 开关 */
      }
      pgBody.appendChild(node);
      if (overflow()){
        pgBody.removeChild(node);
        newPage();
        pgBody.appendChild(node);   /* 单块即超一页时只能顺延，交由浏览器自然分割 */
      }
      i++; continue;
    }
    if (it.kind === "row"){
      if (!curTbody) openTable(it.table, it.table.parentNode);
      const tr = it.tr.cloneNode(true);
      curTbody.appendChild(tr);
      if (overflow()){
        curTbody.removeChild(tr);
        /* 行级回退：本页表若因撤行变空则连骨架一并撤销，换页后重建再装 */
        if (curTbody.children.length === 0 && curWrap && curWrap.parentNode){
          curWrap.parentNode.removeChild(curWrap);
        }
        closeTable();
        /* 标题跟随：若本页最后是小节标题（h2.blk）或校正过程分表小标题
           （.trace-hd），而其表格在本页放不下，标题一并移到下一页，
           避免标题孤悬页底、表格在下一页 */
        let stashHead = null;
        const lastEl = pgBody.lastElementChild;
        if (lastEl && (lastEl.tagName === "H2" || lastEl.classList.contains("trace-hd"))){
          stashHead = lastEl;
          pgBody.removeChild(lastEl);
        }
        newPage();
        if (stashHead) pgBody.appendChild(stashHead);
        openTable(it.table, it.table.parentNode);
        curTbody.appendChild(tr);
        /* 若整行高过一整页：保留在本页交由浏览器自然处理（实际报告不会出现） */
      }
      i++; continue;
    }
    i++;
  }

  /* 回填页码：当前页 / 总页数 */
  const pages = root.querySelectorAll(".pg-foot");
  for (let i = 0; i < pages.length; i++){
    pages[i].textContent = (i + 1) + " / " + pages.length;
  }
  st.remove();
}

/* ---- 冻结表头：第二行表头吸顶位置随第一行实际高度自适应（V1.4.4 第 1 条） ---- */
/* V2.0.7 第 5 条：测量页头与模块页签实际高度，写入 CSS 变量供三段级联 sticky 使用 */
function syncHeaderSticky(){
  try{
    const hd = document.querySelector("header");
    const mb = document.getElementById("modBar");
    const st = document.documentElement.style;
    if (!st || typeof st.setProperty !== "function") return;
    st.setProperty("--hdH", ((hd && hd.offsetHeight) || 0) + "px");
    st.setProperty("--mbH", ((mb && mb.offsetHeight) || 0) + "px");
  }catch(e){}   /* 极端环境下静默降级：仅失去吸顶，不影响功能 */
}
function syncStickyHead(){
  const t = $("cableTable");
  if (!t || !t.querySelectorAll) return;
  const trs = t.querySelectorAll("thead tr");
  if (!trs || trs.length < 2) return;
  const r1 = trs[0];
  const h = (r1.getBoundingClientRect ? r1.getBoundingClientRect().height : 0) || r1.offsetHeight || 0;
  const ths = trs[1].querySelectorAll("th");
  for (let i=0;i<ths.length;i++) ths[i].style.top = Math.round(h) + "px";
}

/* =========================================================================
   第十六部分：模块二 · 高压电缆选型（修改说明 V2.0.1）
   计算依据：GB 50217-2018（不引用 GB/T 16895.6 的任何资料）
   载流量基准条件（附录 C）：空气中 40℃；土壤中 25℃、土壤热阻系数 1.2 K·m/W
   校正体系（附录 D）：
     · 温度校正       Kt = √((θm − θ2)/(θm − θ1))         （D.0.2）
     · 土壤热阻校正   Kb 查表 D.0.3（基准 1.2 K·m/W）
     · 并联敷设校正   Kc 查表 D.0.4（土壤中）/ D.0.5（空气中）/ D.0.6（桥架中）
   与模块一完全独立：独立输入参数、独立电缆设置（LIBS.m2）、独立计算与打印报告
   ========================================================================= */
const H_BASE = {air:40, soil:25, rho:1.2};        /* 载流量基准条件 */
const H_THETA = 90;                               /* XLPE 绝缘导体最高工作温度 ℃ */

/* 表 D.0.3 不同土壤热阻系数时电缆载流量的校正系数（基准 1.2 = 1.00） */
const H_RHO_TBL = [[0.8,1.05],[1.2,1.00],[1.5,0.93],[2.0,0.87],[3.0,0.75]];
const H_RHO_OPTS = [["0.8","0.8（土壤很潮湿，经常下雨）"],["1.2","1.2（土壤潮湿，规律性下雨）"],
                    ["1.5","1.5（土壤较干燥，雨量不大）"],["2.0","2.0（土壤干燥，少雨）"],
                    ["3.0","3.0（多石地层，非常干燥）"]];
/* 表 D.0.4 土壤中直埋多根并行敷设：电缆之间净距(mm) × 并联根数 1~6 */
const H_KC_SOIL = {100:[1.000,0.90,0.85,0.80,0.78,0.75],
                   200:[1.000,0.92,0.87,0.84,0.82,0.81],
                   300:[1.000,0.93,0.90,0.87,0.86,0.85]};
const H_SOIL_GAP = [["100","100"],["200","200"],["300","300"]];
/* 表 D.0.5 空气中单层多根并行敷设：电缆中心距 × 并联根数 1~6 */
const H_KC_AIR = {"S=d":[1.000,0.90,0.85,0.82,0.81,0.80],
                  "S=2d":[1.000,1.00,0.98,0.95,0.93,0.90],
                  "S=3d":[1.000,1.00,1.00,0.98,0.97,0.96]};
const H_AIR_GAP = [["S=d","S=d"],["S=2d","S=2d"],["S=3d","S=3d"]];
/* 表 D.0.6 电缆桥架上无间距配置多层并列电缆：桥架类别 × 叠置层数 1~4 */
const H_KC_TRAY = {ladder:[0.80,0.65,0.55,0.50], tray:[0.70,0.55,0.50,0.45]};
const H_TRAY_GAP = [["ladder1","梯架1层-无间距"],["ladder2","梯架2层-无间距"],["ladder3","梯架3层-无间距"],["ladder4","梯架4层-无间距"],
                    ["tray1","托盘1层-无间距"],["tray2","托盘2层-无间距"],["tray3","托盘3层-无间距"],["tray4","托盘4层-无间距"]];
const H_LAY = [["soil","土壤中"],["air","空气中"],["tray","桥架中"]];
const H_LAY_NAME = {soil:"土壤中", air:"空气中", tray:"桥架中"};
const H_KC_MAXM = 6;                               /* 表 D.0.4 / D.0.5 可查的最大并列根数 */
const H_ULABEL = {"10":"8.7/10kV","35":"26/35kV","110":"64/110kV","220":"127/220kV"};
const H_U_OPTS = [["10","8.7/10kV"],["35","26/35kV"],["110","64/110kV"],["220","127/220kV"]];
/* V2.0.5 第 2 条：电压降允许值按电压等级分档 —— 35 kV 及以上 10%、20 kV 及以下 7%
   （超出判为不满足，在备注与 3.2 校验表中提示） */
const H_DULIM_HI = 10;                             /* 35 kV 及以上 */
const H_DULIM_LO = 7;                              /* 20 kV 及以下 */
function hDuLim(volt){ return (fnum(volt) >= 35) ? H_DULIM_HI : H_DULIM_LO; }
const H_TOPN = 6;                                  /* 每段线路比选展示的候选电缆条数 */
const H_N_MAX = 2;                                 /* V2.0.8：单型号为满足热稳定与电压降尝试的最大并联根数
                                                      （工程上仅考虑单根或 2 根并联；超过 2 根仍不满足即视为该截面不可行，
                                                       应改用更大截面，不得靠堆积根数凑合） */

let HGROUPS = [];                                  /* [{id, name, rows:[{id,from,to,cap,len,m,lay,gap}]}] */
let HRES = null;                                   /* 最近一次计算结果 */
let _hseq = 0;
function hId(p){ _hseq += 1; return p + Date.now().toString(36) + "_" + _hseq; }
/* V2.0.6 第 3 条：各敷设方式的电缆净距默认值（土壤中默认 200 mm） */
const H_GAP_DEF = {soil:"200", air:"S=d", tray:"ladder1"};
function hGapDefault(lay){ return H_GAP_DEF[lay] || hGaps(lay)[0][0]; }
function hNewRow(){ return {id:hId("r"), from:"", to:"", cap:"", len:"", m:"1", lay:"soil", gap:H_GAP_DEF.soil}; }
function hDefaultGroups(){
  const g = {id:hId("g"), name:"第1组", rows:[hNewRow()]};
  return [g];
}
/* 起点 / 终点显示：
   - 输入为数字时自动加编号代码前缀（如代码 F、起点 1 → F1）
   - 输入为非数字（如「升压站」「#1 箱变」）时直接显示录入内容，不加前缀
   结果区与打印报告共用本函数，故两处同步生效 */
function hNodeName(code, v){
  const s = String(v === null || v === undefined ? "" : v).trim();
  if (!/^\d+(\.\d+)?$/.test(s)) return s;
  return (String(code || "").trim() + s);
}
function hGaps(lay){
  return (lay === "air") ? H_AIR_GAP : (lay === "tray" ? H_TRAY_GAP : H_SOIL_GAP);
}
/* ---------------- 线路分组 Excel 导入 / 导出（V1.0.2 修订二新增） ----------------
   列序 = 分组 / 起点 / 终点 / 容量(MW) / 电缆长度(m) / 并联敷设根数M / 敷设方式 / 电缆净距
   —— 与页面表格一致；「分组」列用于归类，同名分组自动合并为一个分组；
   导入前由使用者选择「追加为新的分组」或「覆盖全部分组」（不点按钮则中止导入）。 */
const HGRP_HEAD = ["分组","起点","终点","容量(MW)","电缆长度(m)","并联敷设根数M","敷设方式","电缆净距"];
/* 净距编码 → 显示值（供导出）；找不到时原样输出 */
function hGapLabel(lay, gap){
  const hit = hGaps(lay).find(function(o){ return o[0] === gap; });
  return hit ? hit[1] : String(gap === null || gap === undefined ? "" : gap);
}
/* 敷设方式文本（编码或中文）→ 编码；未识别按土壤中 */
function hLayOfTxt(v){
  const t = String(v === null || v === undefined ? "" : v).replace(/^\s+|\s+$/g, "");
  const hit = H_LAY.find(function(o){ return o[0] === t || o[1] === t; });
  return hit ? hit[0] : "soil";
}
/* 净距文本（编码或显示值）→ 编码；未识别按该敷设方式的默认值 */
function hGapOfTxt(lay, v){
  const t = String(v === null || v === undefined ? "" : v).replace(/^\s+|\s+$/g, "");
  if (!t) return hGapDefault(lay);
  const hit = hGaps(lay).find(function(o){ return o[0] === t || o[1] === t; });
  return hit ? hit[0] : hGapDefault(lay);
}
/* 导出：把全部分组的线路段整理为二维数组（表头 + 数据行） */
function hGrpExportRows(){
  const rows = [HGRP_HEAD.slice()];
  HGROUPS.forEach(function(g){
    g.rows.forEach(function(r){
      rows.push([g.name, r.from, r.to, fnum(r.cap), fnum(r.len), fnum(r.m),
                 H_LAY_NAME[r.lay] || r.lay, hGapLabel(r.lay, r.gap)]);
    });
  });
  return rows;
}
/* ---------- 导出表格的下拉选项（V1.0.2 修订三） ----------
   「敷设方式」为静态下拉；「电缆净距」的选项随同行的敷设方式联动（与页面表格一致）。
   选项清单放在隐藏工作表「选项」中：A 列 = 敷设方式，B / C / D 列 = 土壤中 / 空气中 /
   桥架中三种敷设方式各自的净距清单；并在工作簿中定义同名名称，供 INDIRECT 解析。
   导入时仍按文本解析，未识别的敷设方式 / 净距自动回落默认值。 */
const HGRP_OPT_SHEET = "选项";
const HGRP_COLS = '<cols><col min="1" max="1" width="14" customWidth="1"/>'
  + '<col min="2" max="3" width="13" customWidth="1"/><col min="4" max="4" width="12" customWidth="1"/>'
  + '<col min="5" max="5" width="15" customWidth="1"/><col min="6" max="6" width="17" customWidth="1"/>'
  + '<col min="7" max="7" width="14" customWidth="1"/><col min="8" max="8" width="22" customWidth="1"/></cols>';
function hGrpOptRows(){
  const cols = [H_LAY.map(function(o){ return o[1]; }),
                H_SOIL_GAP.map(function(o){ return o[1]; }),
                H_AIR_GAP.map(function(o){ return o[1]; }),
                H_TRAY_GAP.map(function(o){ return o[1]; })];
  const n = Math.max.apply(null, cols.map(function(c){ return c.length; }));
  const rows = [["敷设方式", "土壤中电缆净距(mm)", "空气中电缆净距", "桥架中电缆净距"]];
  for (let i = 0; i < n; i++)
    rows.push(cols.map(function(c){ return (c[i] === undefined) ? "" : c[i]; }));
  return rows;
}
/* 选项表各列的单元格区间（j = 0/1/2 → 土壤中 / 空气中 / 桥架中） */
function hGrpOptRef(j, len){
  const L = colName(1 + j);
  return HGRP_OPT_SHEET + "!$" + L + "$2:$" + L + "$" + (len + 1);
}
/* 工作簿定义名称：敷设方式中文名 → 该方式的净距清单（供 INDIRECT 解析） */
function hGrpDefNames(){
  const def = function(nm, j, len){
    return '<definedName name="' + nm + '">' + hGrpOptRef(j, len) + '</definedName>';
  };
  return def(H_LAY_NAME.soil, 0, H_SOIL_GAP.length)
       + def(H_LAY_NAME.air,  1, H_AIR_GAP.length)
       + def(H_LAY_NAME.tray, 2, H_TRAY_GAP.length);
}
/* 工作表 1 的数据验证：G 列敷设方式 + H 列净距（随 G 联动）；
   数据行之外再向下留 100 行的空档，便于在 Excel 中续填 */
function hGrpValidations(nRow){
  const last = Math.max(nRow + 100, 200);
  const layList = H_LAY.map(function(o){ return o[1]; }).join(",");
  const soil = hGrpOptRef(0, H_SOIL_GAP.length);
  return '<dataValidations count="2">'
    + '<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1"'
    + ' errorStyle="warning" sqref="G2:G' + last + '" promptTitle="敷设方式"'
    + ' prompt="请从下拉列表中选择：土壤中 / 空气中 / 桥架中">'
    + '<formula1>"' + layList + '"</formula1></dataValidation>'
    + '<dataValidation type="list" allowBlank="1" showInputMessage="1" showErrorMessage="1"'
    + ' errorStyle="warning" sqref="H2:H' + last + '" promptTitle="电缆净距"'
    + ' prompt="选项随同行「敷设方式」联动：土壤中 100 / 200 / 300 mm；空气中 S=d / S=2d / S=3d；'
    + '桥架中 梯架 / 托盘 1~4 层无间距">'
    + '<formula1>IF($G2="",' + soil + ',INDIRECT($G2))</formula1></dataValidation>'
    + '</dataValidations>';
}
function exportHGroups(){
  if (!HGROUPS.length){ alert("尚未添加线路分组，无可导出内容。"); return; }
  const rows = hGrpExportRows();
  const files = [
    {name:"[Content_Types].xml", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/worksheets/sheet2.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>'},
    {name:"_rels/.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>'},
    {name:"xl/workbook.xml", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="线路分组" sheetId="1" r:id="rId1"/><sheet name="' + HGRP_OPT_SHEET + '" sheetId="2" state="hidden" r:id="rId2"/></sheets><definedNames>' + hGrpDefNames() + '</definedNames></workbook>'},
    {name:"xl/_rels/workbook.xml.rels", data:'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet2.xml"/></Relationships>'},
    {name:"xl/worksheets/sheet1.xml", data:buildXlsx(rows, {cols:HGRP_COLS, validations:hGrpValidations(rows.length)})},
    {name:"xl/worksheets/sheet2.xml", data:buildXlsx(hGrpOptRows())}
  ];
  const url = URL.createObjectURL(zip(files));
  const a = document.createElement("a");
  a.href = url;
  a.download = "线路分组表V1.0.4-模块二高压电缆.xlsx";
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  setTimeout(function(){ URL.revokeObjectURL(url); }, 3000);
}
/* 表头映射（按关键字定位，列序可调换） */
function hGrpMap(r){
  const find = function(k){
    return r.findIndex(function(x){ return String(x === null || x === undefined ? "" : x).indexOf(k) >= 0; });
  };
  return {grp:find("分组"), from:find("起点"), to:find("终点"), cap:find("容量"),
          len:find("长度"), m:find("根数"), lay:find("敷设方式"), gap:find("净距")};
}
/* 解析为 [{name, rows:[{from,to,cap,len,m,lay,gap}]}]（保持表内顺序，同名分组归并） */
function hGrpParse(rows){
  let head = -1, map = null;
  for (let i = 0; i < Math.min(rows.length, 10); i++){
    const r = rows[i] || [];
    if (r.findIndex(function(x){ return String(x === null || x === undefined ? "" : x).indexOf("起点") >= 0; }) >= 0){
      head = i; map = hGrpMap(r); break;
    }
  }
  if (head < 0 || !map || map.from < 0 || map.to < 0)
    throw new Error("未找到表头（需含「起点」「终点」列，请用本工具「⬇ 导出 Excel」得到的表格填写）");
  const out = [], byName = {};
  const gv = function(r, i){
    if (i < 0 || !r || r[i] === undefined || r[i] === null) return "";
    return String(r[i]).replace(/^\s+|\s+$/g, "");
  };
  for (let i = head + 1; i < rows.length; i++){
    const r = rows[i] || [];
    const from = gv(r, map.from), to = gv(r, map.to);
    if (!from && !to) continue;                       /* 起点与终点均空 → 跳过 */
    const nm = gv(r, map.grp) || ("第" + (out.length + 1) + "组");
    let g = byName[nm];
    if (!g){ g = {name:nm, rows:[]}; byName[nm] = g; out.push(g); }
    const lay = hLayOfTxt(gv(r, map.lay));
    g.rows.push({from:from, to:to, cap:gv(r, map.cap), len:gv(r, map.len),
                 m:(gv(r, map.m) || "1"), lay:lay, gap:hGapOfTxt(lay, gv(r, map.gap))});
  }
  return out;
}
/* 应用导入结果：mode = "append"（追加为新分组）/ "replace"（覆盖全部分组） */
function hGrpApply(groups, mode){
  invalidateResult("m2");
  const used = {};
  HGROUPS.forEach(function(g){ used[g.name] = 1; });
  const built = groups.map(function(g){
    let nm = g.name;
    if (mode === "append" && used[nm]){                 /* 同名分组改名，避免歧义 */
      let i = 2;
      while (used[nm + "（" + i + "）"]) i++;
      nm = nm + "（" + i + "）";
    }
    used[nm] = 1;
    const src = g.rows.length ? g.rows : [{}];
    return {id:hId("g"), name:nm, rows:src.map(function(r){
      const lay = r.lay || "soil";
      return {id:hId("r"), from:r.from || "", to:r.to || "", cap:r.cap || "", len:r.len || "",
              m:r.m || "1", lay:lay, gap:r.gap || hGapDefault(lay)};
    })};
  });
  HGROUPS = (mode === "replace") ? built : HGROUPS.concat(built);
  if (!HGROUPS.length) HGROUPS = hDefaultGroups();
  renderHGroups();
}
/* 导入方式询问框：追加为新的分组 / 覆盖全部分组 / 取消 */
function hAskImportMode(nGrp, nRow, fn){
  const mask = document.createElement("div");
  mask.className = "modal-mask";
  mask.id = "hImpMask";
  mask.innerHTML = '<div class="modal" style="width:min(560px,94vw);">'
    + '<div class="modal-head"><b>导入线路分组</b><span class="hint">已解析 ' + nGrp + ' 个分组 · ' + nRow + ' 段线路</span></div>'
    + '<div class="modal-body" style="font-size:13px; line-height:1.95; color:#334155;">'
    + '请选择导入方式：<br>'
    + '· <b>追加为新的分组</b>：保留现有 ' + HGROUPS.length + ' 个分组，把表格内容追加在后面；<br>'
    + '· <b>覆盖全部分组</b>：先清空现有 ' + HGROUPS.length + ' 个分组，再按表格内容重建。'
    + '</div>'
    + '<div class="modal-foot">'
    + '<button class="primary" id="hImpAppend" style="flex:0 0 auto;">追加为新的分组</button>'
    + '<button class="ghost" id="hImpReplace" style="flex:0 0 auto;">覆盖全部分组</button>'
    + '<span class="spacer"></span>'
    + '<button class="mini" id="hImpCancel">取消</button>'
    + '</div></div>';
  document.body.appendChild(mask);
  const done = function(mode){
    const m = document.getElementById("hImpMask");
    if (m && m.parentNode) m.parentNode.removeChild(m);
    fn(mode);
  };
  mask.querySelector("#hImpAppend").onclick = function(){ done("append"); };
  mask.querySelector("#hImpReplace").onclick = function(){ done("replace"); };
  mask.querySelector("#hImpCancel").onclick = function(){ done(null); };
  mask.addEventListener("click", function(e){ if (e.target === mask) done(null); });
}
function bindHGrpImport(){
  const el = $("hGrpFile");
  if (!el || el.__hbound) return;
  el.__hbound = true;
  el.addEventListener("change", async function(){
    const f = this.files && this.files[0];
    if (!f) return;
    let groups = null, err = "";
    try{
      if (f.size > 16 * 1024 * 1024) throw new Error("请将导入表格拆分至每个文件 16 MB 以内");
      let rows;
      if (/\.csv$/i.test(f.name)){
        const txt = await f.text();
        rows = txt.split(/\r?\n/).filter(function(x){ return x.trim(); })
                 .map(function(line){ return splitCsv(line); });
      } else {
        rows = await readXlsx(await f.arrayBuffer());
      }
      groups = hGrpParse(rows);
    }catch(e){ err = e.message; }
    this.value = "";
    if (err){ alert("导入失败：" + err); return; }
    if (!groups.length){ alert("表格中没有可导入的线路段（请检查「起点」「终点」是否填写）。"); return; }
    const nRow = groups.reduce(function(a, g){ return a + g.rows.length; }, 0);
    hAskImportMode(groups.length, nRow, function(mode){
      if (!mode) return;
      hGrpApply(groups, mode);
      alert("已" + (mode === "append" ? "追加" : "覆盖") + "导入 " + groups.length + " 个分组、共 " + nRow + " 段线路。");
    });
  });
}
/* ---- 分组 / 线路段的增删改 ---- */
function addHGroup(){
  HGROUPS.push({id:hId("g"), name:"第" + (HGROUPS.length + 1) + "组", rows:[hNewRow()]});
  renderHGroups();
}
function delHGroup(gid){
  const g = HGROUPS.find(x => x.id === gid);
  if (!g) return;
  if (!confirm("确定删除分组「" + g.name + "」及其全部线路段吗？")) return;
  HGROUPS = HGROUPS.filter(x => x.id !== gid);
  renderHGroups();
}
/* V1.0.2：refId 为空 → 追加到最下方（原行为）；
   指定 refId 时按 where = "before" / "after" 在指定行的上 / 下方插入一行 */
function addHRow(gid, refId, where){
  const g = HGROUPS.find(x => x.id === gid);
  if (!g) return;
  const nr = hNewRow();
  if (refId){
    const i = g.rows.findIndex(x => x.id === refId);
    if (i >= 0){
      g.rows.splice(where === "before" ? i : i + 1, 0, nr);
      renderHGroups();
      return;
    }
  }
  g.rows.push(nr);
  renderHGroups();
}
function delHRow(gid, rid){
  const g = HGROUPS.find(x => x.id === gid);
  if (!g) return;
  if (g.rows.length <= 1){ alert("每个分组至少保留一段线路。"); return; }
  g.rows = g.rows.filter(r => r.id !== rid);
  renderHGroups();
}
function setHGName(gid, v){
  const g = HGROUPS.find(x => x.id === gid);
  if (g) g.name = v;
}
function setHRow(rid, f, v){
  for (const g of HGROUPS){
    const r = g.rows.find(x => x.id === rid);
    if (!r) continue;
    r[f] = v;
    if (f === "lay"){                       /* 敷设方式变化 → 电缆净距选项与默认值随之切换 */
      r.gap = hGapDefault(v);
      renderHGroups();
    }
    return;
  }
}
/* ---- 分组表格渲染 ---- */
function renderHGroups(){
  const box = $("hGroups");
  if (!box) return;
  if (!HGROUPS.length){
    box.innerHTML = '<div class="empty-tip">尚未添加分组。<br>点击上方「＋ 添加分组」建立第一组线路表。</div>';
    return;
  }
  let html = "";
  HGROUPS.forEach(g=>{
    html += '<div class="hgrp" data-g="' + g.id + '">'
      + '<div class="hgrp-hd">'
      + '<input class="gname" value="' + esc(g.name) + '" title="可修改分组名称" data-input="setHGName" data-p0="' + esc(g.id) + '" data-p1="@value">'
      + '<span class="hint">共 ' + g.rows.length + ' 段</span><span class="sp"></span>'
      + '<button class="mini" data-click="addHRow" data-p0="' + esc(g.id) + '">＋ 添加线路</button>'
      + '<button class="mini danger" data-click="delHGroup" data-p0="' + esc(g.id) + '">删除分组</button>'
      + '</div>'
      + '<div class="tbl-scroll"><table class="h-tbl">'
      /* V2.0.5 第 1 条：固定列宽（起点/终点/容量/长度/M/敷设方式/净距/操作） */
      + '<colgroup><col style="width:12%"><col style="width:12%"><col style="width:12%">'
      + '<col style="width:13%"><col style="width:12%"><col style="width:15%">'
      + '<col style="width:11%"><col style="width:13%"></colgroup>'
      + '<thead><tr>'
      + '<th>起点</th><th>终点</th><th>容量<br>(MW)</th><th>电缆长度<br>(m)</th>'
      + '<th title="只用于查取并联敷设校正系数 Kc，不代表本回路实际电缆根数（实际根数 N 由计算得出）">并联敷设<br>根数 M</th>'
      + '<th>敷设方式</th><th>电缆净距<br>(mm / S)</th><th>操作</th>'
      + '</tr></thead><tbody>';
    g.rows.forEach(r=>{
      const gaps = hGaps(r.lay);
      html += '<tr>'
        /* V2.0.5 第 4 条：起点 / 终点 / 容量 / 电缆长度不再给出举例数值或文字，留空表 */
        + '<td><input type="text" value="' + esc(r.from) + '" data-input="setHRow" data-p0="' + esc(r.id) + '" data-p1="from" data-p2="@value"></td>'
        + '<td><input type="text" value="' + esc(r.to) + '" data-input="setHRow" data-p0="' + esc(r.id) + '" data-p1="to" data-p2="@value"></td>'
        + '<td><input type="number" step="any" value="' + esc(r.cap) + '" data-input="setHRow" data-p0="' + esc(r.id) + '" data-p1="cap" data-p2="@value"></td>'
        + '<td><input type="number" step="any" value="' + esc(r.len) + '" data-input="setHRow" data-p0="' + esc(r.id) + '" data-p1="len" data-p2="@value"></td>'
        + '<td><input type="number" min="1" step="1" value="' + esc(r.m) + '" title="只用于查取并联敷设校正系数 Kc；本回路实际电缆根数由计算得出" data-input="setHRow" data-p0="' + esc(r.id) + '" data-p1="m" data-p2="@value"></td>'
        + '<td><select data-change="setHRow" data-p0="' + esc(r.id) + '" data-p1="lay" data-p2="@value">'
        +   H_LAY.map(o => '<option value="' + o[0] + '"' + (r.lay === o[0] ? " selected" : "") + '>' + o[1] + '</option>').join("")
        + '</select></td>'
        + '<td><select class="h-gap-sel" data-change="setHRow" data-p0="' + esc(r.id) + '" data-p1="gap" data-p2="@value">'
        +   gaps.map(o => '<option value="' + o[0] + '"' + (r.gap === o[0] ? " selected" : "") + '>' + o[1] + '</option>').join("")
        + '</select></td>'
        + '<td class="rowops">'
        + '<button title="在该行上方插入一行" data-click="addHRow" data-p0="' + esc(g.id) + '" data-p1="' + esc(r.id) + '" data-p2="before">＋↑</button>'
        + '<button title="在该行下方插入一行" data-click="addHRow" data-p0="' + esc(g.id) + '" data-p1="' + esc(r.id) + '" data-p2="after">＋↓</button>'
        + '<button class="dl" title="删除该段线路" data-click="delHRow" data-p0="' + esc(g.id) + '" data-p1="' + esc(r.id) + '">✕</button></td>'
        + '</tr>';
    });
    html += '</tbody></table></div></div>';
  });
  box.innerHTML = html;
}
/* ---- 通用参数读取 ---- */
function hReadCfg(){
  const volt = String($("hVolt").value);
  const cosphi = fnum($("hCosphi").value);
  const tk = fnum($("hTk").value);
  const tAir = fnum($("hTAir").value);
  const tSoil = fnum($("hTSoil").value);
  const rho = fnum($("hRho").value);
  const ik = fnum($("hIk").value);
  const duIn = fnum($("hDuLim") ? $("hDuLim").value : "");   /* V2.0.6 第 5 条：电压降允许值（%） */
  const prefSingle = !($("hPrefSingle") && !$("hPrefSingle").checked);   /* V2.0.7 第 4 条：未勾选才为 false */
  if (!isNum2(cosphi) || !(cosphi >= 0.5 && cosphi <= 1)) throw new Error("功率因数 cosφ 应在 0.5 ~ 1.0 之间。");
  if (!isNum2(tk) || tk <= 0) throw new Error("短路时间应大于 0 s（默认 0.15 s）。");
  if (!isNum2(tAir) || tAir >= H_THETA) throw new Error("空气环境温度应低于电缆导体最高工作温度（" + H_THETA + "℃）。");
  if (!isNum2(tSoil) || tSoil >= H_THETA) throw new Error("土壤环境温度应低于电缆导体最高工作温度（" + H_THETA + "℃）。");
  if (!isNum2(rho)) throw new Error("请选择土壤热阻系数。");
  if (!HGROUPS.length) throw new Error("请至少添加一个线路分组。");
  HGROUPS.forEach(g=>{
    if (!g.rows.length) throw new Error("分组「" + g.name + "」中没有任何线路段。");
    g.rows.forEach((r, i)=>{
      const no = g.name + " 第" + (i + 1) + " 段";
      if (!String(r.from).trim() || !String(r.to).trim()) throw new Error(no + "：请填写起点与终点。");
      if (!isNum2(r.cap) || parseFloat(r.cap) <= 0) throw new Error(no + "：请填写有效的容量（MW）。");
      if (!isNum2(r.len) || parseFloat(r.len) <= 0) throw new Error(no + "：请填写有效的电缆长度（m）。");
      if (!Number.isSafeInteger(Number(r.m)) || Number(r.m) < 1) throw new Error(no + "：并联敷设根数 M 应为不小于 1 的整数（该值只用于查取并联敷设校正系数 Kc）。");
    });
  });
  return {volt:volt, uLabel:H_ULABEL[volt] || (volt + "kV"), cosphi:cosphi, tk:tk, tAir:tAir, tSoil:tSoil,
          rho:rho, rhoKc:hRhoKc(rho), ik:isNum2(ik) ? ik : 0,
          dulim:(isNum2(duIn) && duIn > 0) ? duIn : hDuLim(volt),
          duLimBy:(isNum2(duIn) && duIn > 0) ? "输入值" : "按电压等级",
          prefSingle:prefSingle,
          code:String($("hCode").value || "").trim(), proj:String($("hProjName").value || "").trim()};
}
function hRhoKc(rho){
  const f = H_RHO_TBL.find(x => Math.abs(x[0] - rho) < 1e-9);
  return f ? f[1] : 1;
}
/* 温度校正系数 Kt（D.0.2）：θ1 = 空气中基准 40℃ / 土壤中基准 25℃ */
function hKtOf(env, t){
  const base = (env === "soil") ? H_BASE.soil : H_BASE.air;
  const v = (H_THETA - t) / (H_THETA - base);
  return Math.sqrt(Math.max(0, v));
}
/* 并联敷设系数 Kc：按敷设方式取 D.0.4 / D.0.5 / D.0.6 */
function hKcOf(lay, gap, M){
  const m = Math.max(1, Math.round(M));
  if (lay === "soil"){
    const row = H_KC_SOIL[String(gap)] || H_KC_SOIL["100"];
    const idx = Math.min(m, H_KC_MAXM);
    return {v:row[idx - 1], src:"表 D.0.4", over:(m > H_KC_MAXM)};
  }
  if (lay === "air"){
    const row = H_KC_AIR[gap] || H_KC_AIR["S=d"];
    const idx = Math.min(m, H_KC_MAXM);
    return {v:row[idx - 1], src:"表 D.0.5", over:(m > H_KC_MAXM)};
  }
  const isTray = String(gap).indexOf("tray") === 0;
  const layer = Math.max(1, Math.min(4, parseInt(String(gap).replace(/[^0-9]/g, ""), 10) || 1));
  const row = isTray ? H_KC_TRAY.tray : H_KC_TRAY.ladder;
  return {v:row[layer - 1], src:"表 D.0.6" + (isTray ? "（托盘）" : "（梯架）") + " · 叠置 " + layer + " 层"};
}
/* 电缆基础载流量：土壤中取「土壤中」列，空气中 / 桥架中取「空气中」列 */
function hAmpOf(e, env){
  const v = fnum(env === "soil" ? e.soil : e.air);
  return (v && v > 0) ? v : null;
}
function hPriceOf(e){
  const m = fnum(e.m), i = fnum(e.i);
  if (m === null && i === null) return null;
  const tot = (m || 0) + (i || 0);
  return tot > 0 ? {m:(m || 0), i:(i || 0), total:tot} : null;
}
/* ---- 单段线路计算 ---- */
function hCalcRow(cfg, g, row, lib){
  const U = parseFloat(cfg.volt);
  const cosphi = cfg.cosphi;
  const sinphi = Math.sqrt(Math.max(0, 1 - cosphi * cosphi));
  const P = parseFloat(row.cap);                    /* MW */
  const L = parseFloat(row.len);                    /* m */
  const M = Math.max(1, parseInt(row.m, 10));
  const lay = row.lay, gap = row.gap;
  const env = (lay === "soil") ? "soil" : "air";
  const I = P * 1000 / (Math.sqrt(3) * U * cosphi);  /* 工作电流 A */
  const t = (env === "soil") ? cfg.tSoil : cfg.tAir;
  const Kt = hKtOf(env, t);
  const Kb = (env === "soil") ? cfg.rhoKc : null;
  const kci = hKcOf(lay, gap, M);
  const Kc = kci.v;
  const Kz = Kt * (Kb === null ? 1 : Kb) * Kc;   /* V1.0.4：综合校正系数（未参与的系数不计入） */
  const cands = [];
  lib.forEach(e=>{
    const Ib = hAmpOf(e, env);
    if (Ib === null) return;
    /* 单根电缆校正后载流量：Kc 按本段录入的「并联敷设根数 M」查表取用（M 仅用于取 Kc） */
    const corr = Ib * Kt * (Kb === null ? 1 : Kb) * Kc;
    /* V2.0.8：载流量是硬门槛 —— 先按载流量算出所需的最小并联根数 N0，再在此基础上校核热稳定与电压降 */
    const N0 = (corr > 0) ? Math.max(1, Math.ceil(I / corr - 1e-9)) : null;
    const C = cOf(e), R = rOf(e), X = xOf(e);
    const Lkm = (isFinite(L) && L > 0) ? (L / 1000) : 0;   /* 未填长度则不作压降校验 */
    /* 给定并联根数 K 时的一次校核：载流量 / 热稳定 / 电压降
       （Ssc 与 Δu 均与 K 成反比，三项对 K 单调 —— 自 N0 递增找到的第一个全满足根数即最小可行根数） */
    const st = (K)=>{
      const tot = corr * K;
      const okAmp = (tot >= I - 1e-9);
      /* GB 50217-2018 附录 E：S = 100·Ik·√t ÷ (C·K)，Ik 单位 A（与 3.1 表头一致） */
      const Ssc = (cfg.ik > 0 && cfg.tk > 0) ? 100 * cfg.ik * Math.sqrt(cfg.tk) / C / K : null;
      const okSc = (Ssc === null) ? true : (e.s >= Ssc - 1e-9);
      /* Δu% = √3·(I/K)·L·(R·cosφ + X·sinφ) / U × 100 ；L 由 m 换算为 km，U 由 kV 换算为 V */
      const du = (Lkm > 0) ? Math.sqrt(3) * (I / K) * Lkm * (R * cosphi + X * sinphi) / (U * 1000) * 100 : 0;
      const okVd = (Lkm > 0) ? (du <= cfg.dulim + 1e-9) : true;
      return {K:K, tot:tot, okAmp:okAmp, Ssc:Ssc, okSc:okSc, du:du, okVd:okVd,
              okAll:(okAmp && okSc && okVd)};
    };
    /* 自 N0 起逐根递增，取最小的「载流量 + 热稳定 + 电压降」全满足根数 N（上限 H_N_MAX 根） */
    let N = null, best = null;
    if (N0 !== null){
      for (let K = N0; K <= H_N_MAX; K++){
        const s = st(K);
        if (s.okAll){ N = K; best = s; break; }
      }
    }
    /* 无全满足解时按 N0（或上限）展示状态，供「比选明细」说明该型号不满足的原因 */
    const shown = best || st(N0 === null ? H_N_MAX : Math.min(N0, H_N_MAX));
    const price = hPriceOf(e);
    const cnt = (e.core === 1) ? 3 * shown.K : shown.K;   /* 单芯按 3 根一组 */
    const cost = price ? price.total * cnt * L : null;
    cands.push({e:e, Ib:Ib, corr:corr, N:N, N0:N0, tot:shown.tot, okAmp:shown.okAmp, C:C,
                Ssc:shown.Ssc, okSc:shown.okSc, R:R, X:X, du:shown.du, okVd:shown.okVd,
                price:price, cnt:cnt, cost:cost, feasible:shown.okAll});
  });
  const feas = cands.filter(c => c.feasible);
  let rec = null;
  if (feas.length){
    /* V2.0.8 第 2 条：只在「载流量 + 热稳定 + 电压降」三项全部满足的候选（各自的最小可行根数）中推荐；
       三项不全满足的候选一律不作为推荐方案（缺陷修复：旧版会在无全满足候选时退回推荐压降超限方案）。
       勾选「优先选用单根电缆」：N 升序为主键（1 根三芯最优先），同根数按经济性；
       不勾选：直接按经济性（造价 → 截面 → 铜芯优先 → 三芯优先） */
    const byEco = (a,b)=> ((a.cost !== null && a.cost > 0) ? a.cost : Infinity) - ((b.cost !== null && b.cost > 0) ? b.cost : Infinity)
                       || a.e.s - b.e.s || ((a.e.mat === "Cu" ? 0 : 1) - (b.e.mat === "Cu" ? 0 : 1))
                       || ((a.e.core === 3 ? 0 : 1) - (b.e.core === 3 ? 0 : 1));
    const pool = feas.slice();
    if (cfg.prefSingle){ pool.sort((a,b)=> a.N - b.N || byEco(a,b)); rec = pool[0]; }
    else { pool.sort(byEco); rec = pool[0]; }
  }
  const flags = [];
  if (kci.over) flags.push("并联敷设根数 > " + H_KC_MAXM + " 根，Kc 按 " + H_KC_MAXM + " 根取值");
  if (rec && rec.N !== null && rec.N > M)
    flags.push("计算需 " + rec.N + " 根并联，大于并联敷设根数 " + M + " 根（Kc 按 " + M + " 根取值），建议核对");
  if (rec && rec.N0 !== null && rec.N > rec.N0)
    flags.push("按载流量需 " + rec.N0 + " 根，为满足热稳定与电压降增至 " + rec.N + " 根");
  if (!rec && cands.length)
    flags.push("无同时满足载流量、热稳定与电压降的电缆方案（工程上最多按 " + H_N_MAX
             + " 根并联考虑，不靠增加根数凑合），建议加大截面或放宽电压降允许值");
  if (!cands.length) flags.push("无 " + cfg.uLabel + " 电缆数据（或载流量未录入）");
  return {g:g, row:row, seg:hNodeName(cfg.code, row.from) + "→" + hNodeName(cfg.code, row.to),
          from:hNodeName(cfg.code, row.from), to:hNodeName(cfg.code, row.to),
          P:P, L:L, M:M, N:(rec ? rec.N : null), lay:lay, layName:H_LAY_NAME[lay] || lay,
          gapName:(hGaps(lay).find(o=>o[0] === gap) || [gap, gap])[1],
          env:env, I:I, t:t, Kt:Kt, Kb:Kb, Kc:Kc, Kz:Kz, kcSrc:kci.src, KcAst:kci,
          cands:cands, rec:rec, okAll:(rec ? (rec.okAmp && rec.okSc && rec.okVd) : false), flags:flags};
}
function hCalcAll(cfg){
  const libAll = (LIBS.m2 || []).filter(e => String(e.u) === String(cfg.volt));
  const libOk  = libAll.filter(e => e.use !== false);
  if (!libAll.length) throw new Error("模块二电缆库中没有 " + cfg.uLabel + " 电压等级的电缆数据，请点击「⚙ 电缆设置」添加（模块二与模块一数据相互独立）。");
  if (!libOk.length) throw new Error(cfg.uLabel + " 电压等级的电缆均未勾选「参与计算」，请在「⚙ 电缆设置」中勾选后保存。");
  const groups = HGROUPS.map(g=>({id:g.id, name:g.name, rows:g.rows.map(r => hCalcRow(cfg, g, r, libOk))}));
  return {cfg:cfg, groups:groups, at:new Date()};
}
/* ---- 结果渲染 ---- */
function hFmtCable(rec){
  if (!rec || rec.cnt === null || rec.cnt === undefined) return "—";
  return rec.cnt + "×（" + rec.e.name + "）";
}
function hRenderResults(res){
  const cfg = res.cfg;
  let html = "";
  /* V2.0.1 第 3 条：本行仅显示工程名称，不再显示编号代码 */
  html += '<div class="proj-line">工程名称：<b>' + (cfg.proj ? esc(cfg.proj) : "—") + '</b></div>';
  html += '<h2 class="blk">一、通用参数与计算依据 <span class="blk-tip">GB 50217-2018 附录 C / D</span></h2>';
  html += '<div class="hres-meta">'
        + '电压等级：<b>' + cfg.volt + ' kV</b>（电缆电压标识 ' + cfg.uLabel + '）　'
        + '功率因数 cosφ：<b>' + cfg.cosphi + '</b>　'
        + '短路电流：<b>' + (cfg.ik > 0 ? cfg.ik + ' A' : "—") + '</b>　'
        + '短路时间：<b>' + cfg.tk + ' s</b><br>'
        + '空气环境温度：<b>' + cfg.tAir + ' ℃</b>（基准 ' + H_BASE.air + ' ℃）　'
        + '土壤环境温度：<b>' + cfg.tSoil + ' ℃</b>（基准 ' + H_BASE.soil + ' ℃）　'
        + '土壤热阻系数：<b>' + cfg.rho + ' K·m/W</b>（基准 ' + H_BASE.rho + ' K·m/W）'
        + '</div>';
  html += '<div class="note p-hide">载流量基准条件（GB 50217-2018 附录 C）：空气中 40℃；土壤中 25℃、土壤热阻系数 1.2 K·m/W。'
        + '温度校正 K<sub>t</sub> = √((θ<sub>m</sub> − θ<sub>2</sub>)/(θ<sub>m</sub> − θ<sub>1</sub>))，θ<sub>m</sub> = ' + H_THETA + '℃；'
        + '土壤热阻校正 K<sub>b</sub> 按表 D.0.3；并联敷设校正 K<sub>c</sub> 按敷设方式分别查表 D.0.4（土壤中）/ D.0.5（空气中）/ D.0.6（桥架中），'
    + '<b>K<sub>c</sub> 按各段录入的「并联敷设根数 M」取值</b>；实际电缆并联根数 N 由工作电流与单根校正后载流量计算得出。'
    + '综合校正系数 K<sub>z</sub> = 实际参与的校正系数之积（K<sub>t</sub> × K<sub>b</sub> × K<sub>c</sub>；空气中敷设无热阻校正，K<sub>b</sub> 不计入）。</div>';

  /* 二、各分组逐段计算结果 */
  html += '<h2 class="blk">二、线路分组逐段选型结果 <span class="blk-tip">电缆型号 = N×（电缆型号）；N 为满足载流量、热稳定与电压降所需的并联根数（工程上最多 ' + H_N_MAX + ' 根），M 仅用于查取并联敷设校正系数 K<sub>c</sub></span></h2>';
  res.groups.forEach(g=>{
    html += '<h3 class="gh">' + esc(g.name) + '</h3>';
    html += '<div class="tbl-scroll"><table><thead><tr>'
      + '<th>序号</th><th>起点</th><th>终点</th><th>容量<br>(MW)</th><th>电缆长度<br>(m)</th><th>并联敷设<br>根数 M</th>'
      + '<th>敷设方式</th><th>电缆净距</th><th>工作电流<br>(A)</th>'
      + '<th>温度校正<br>系数 K<sub>t</sub></th><th>土壤热阻<br>校正 K<sub>b</sub></th><th>并联敷设<br>系数 K<sub>c</sub></th><th>综合校正<br>系数 K<sub>z</sub></th>'
      + '<th>电缆型号<br>（N×型号）</th><th>原始载流量<br>(A)</th><th>校正后载流量<br>(A/根)</th><th>N 根总载流量<br>(A)</th>'
      + '<th>热稳定最小<br>截面(mm²)</th><th>电压降<br>(%)</th><th>判定与备注</th>'
      + '</tr></thead><tbody>';
    g.rows.forEach((x, i)=>{
      const rec = x.rec;
      html += '<tr>'
        + '<td>' + (i + 1) + '</td>'
        + '<td>' + esc(x.from) + '</td><td>' + esc(x.to) + '</td>'
        + '<td>' + fx(x.P, 2) + '</td><td>' + fx(x.L, 0) + '</td><td>' + x.M + '</td>'
        + '<td>' + x.layName + '</td><td>' + esc(x.gapName) + '</td>'
        + '<td><b>' + fx(x.I, 1) + '</b></td>'
        + '<td>' + fx(x.Kt, 4) + '</td>'
        + '<td>' + (x.Kb === null ? "—" : fx(x.Kb, 3)) + '</td>'
        + '<td>' + fx(x.Kc, 3) + '</td>'
        + '<td>' + fx(x.Kz, 4) + '</td>'
        + '<td class="l"><b>' + esc(hFmtCable(rec)) + '</b></td>'
        + '<td>' + (rec ? fx(rec.Ib, 1) : "—") + '</td>'
        + '<td>' + (rec ? fx(rec.corr, 1) : "—") + '</td>'
        + '<td>' + (rec ? fx(rec.tot, 1) : "—") + '</td>'
        + '<td>' + (rec && rec.Ssc !== null ? fx(rec.Ssc, 1) : "—") + '</td>'
        + '<td>' + (rec ? fx(rec.du, 2) : "—") + '</td>'
        + '<td class="l">' + (x.flags.length ? x.flags.join("；") : (x.okAll ? '<span class="tag ok">满足</span>' : '<span class="tag no">需复核</span>')) + '</td>'
        + '</tr>';
    });
    html += '</tbody></table></div>';
  });

  /* 三、热稳定及压降计算结果（V2.0.1 第 4 条：体现热稳定与压降的计算过程） */
  const sinphi = Math.sqrt(Math.max(0, 1 - cfg.cosphi * cfg.cosphi));
  html += '<h2 class="blk">三、热稳定及压降计算结果 <span class="blk-tip">按各段推荐电缆逐段代入计算过程</span></h2>';
  const thetaP = THETA_DEFAULT;
  html += '<div class="note p-hide">'
    + '<b>短路热稳定（GB 50217-2018 附录 E）</b>：S ≥ 100·√Q ÷ C，Q = I<sub>k</sub>²·t；'
    + 'C = √( q·J·ln( (1+α(θ<sub>m</sub>−20)) ÷ (1+α(θ<sub>p</sub>−20)) ) ÷ (α·k·ρ) ) ÷ η。<br>'
    + '式中 q 为单位体积热容量（铜 ' + SC_Q.Cu + ' / 铝 ' + SC_Q.Al + ' J·cm⁻³·℃⁻¹），J = ' + SC_J.toFixed(1) + '，'
    + 'θ<sub>m</sub> = ' + SC_TM + '℃（XLPE 短路时导体最高允许温度），θ<sub>p</sub> = θ<sub>H</sub> = ' + thetaP + '℃（各电缆「最高允许温度」取值），'
    + 'α 为 20℃ 电阻温度系数（铜 ' + SC_ALPHA.Cu + ' / 铝 ' + SC_ALPHA.Al + ' ℃⁻¹），k = ' + SC_K
    + '（交流/直流电阻比），ρ 为 20℃ 电阻系数（铜 1.72×10⁻⁶ / 铝 2.826×10⁻⁶ Ω·cm²/cm），η = ' + SC_ETA.toFixed(2) + '。<br>'
    + '代入得热稳定系数：<b>铜芯 C = ' + fx(scFactor("Cu", thetaP), 2) + '　铝芯 C = ' + fx(scFactor("Al", thetaP), 2) + '</b>'
    + '（等价旧表值量纲：铜 ' + fx(scFactorTab("Cu", thetaP), 2) + ' / 铝 ' + fx(scFactorTab("Al", thetaP), 2) + '）；'
    + 'N 为该段按载流量计算所需的实际并联根数（每根分担 I<sub>k</sub>/N）。<br>'
    + '<b>电压降</b>：Δu% = √3·(I/N)·L·(R·cosφ + X·sinφ) ÷ U × 100。I 为该段工作电流（A），L 为电缆长度（km），'
    + 'U 为线电压（V），R、X 为导体交流电阻与电抗（Ω/km），cosφ 为功率因数。'
    + '</div>';

  /* 3.1 短路热稳定校验 */
  html += '<h3 class="gh">3.1 短路热稳定校验</h3>';
  html += '<div class="tbl-scroll"><table><thead><tr>'
    + '<th>线路段</th><th style="text-align:left;">推荐电缆（根数×型号）</th>'
    + '<th>短路电流 I<sub>k</sub><br>(A)</th><th>短路时间 t<br>(s)</th><th>热稳定系数 C</th><th>并联根数 N</th>'
    + '<th>计算过程 S = 100·I<sub>k</sub>·√t ÷ (C·N)</th>'
    + '<th>热稳定最小截面<br>(mm²)</th><th>电缆截面<br>(mm²)</th><th>判定</th>'
    + '</tr></thead><tbody>';
  res.groups.forEach(g=>{
    g.rows.forEach(x=>{
      const rec = x.rec;
      let expr, C = null, Smin = null;
      if (!rec){
        expr = "该段暂无可用电缆数据";
      } else {
        C = rec.C; Smin = rec.Ssc;
        expr = (Smin === null)
          ? "未填写短路电流或短路时间，不作热稳定校验"
          : ("100 × " + fx(cfg.ik, 0) + " × √" + fx(cfg.tk, 3) + " ÷ (" + fx(C, 2) + " × " + (rec.N === null ? x.M : rec.N) + ") = " + fx(Smin, 2));
      }
      html += '<tr>'
        + '<td>' + esc(x.seg) + '</td>'
        + '<td class="l">' + esc(hFmtCable(rec)) + '</td>'
        + '<td>' + (cfg.ik > 0 ? fx(cfg.ik, 0) : "—") + '</td>'
        + '<td>' + fx(cfg.tk, 3) + '</td>'
        + '<td>' + (C === null ? "—" : fx(C, 2)) + '</td>'
        + '<td>' + (rec ? (rec.N === null ? x.M : rec.N) : x.M) + '</td>'
        + '<td class="expr">' + expr + '</td>'
        + '<td>' + (Smin === null ? "—" : fx(Smin, 2)) + '</td>'
        + '<td>' + (rec ? rec.e.s : "—") + '</td>'
        + '<td>' + (!rec ? "—" : (rec.Ssc === null ? '<span class="tag na">—</span>'
                  : (rec.okSc ? '<span class="tag ok">满足</span>' : '<span class="tag no">不满足</span>'))) + '</td>'
        + '</tr>';
    });
  });
  html += '</tbody></table></div>';

  /* 3.2 电压降校验 */
  html += '<h3 class="gh">3.2 电压降校验</h3>';
  html += '<div class="tbl-scroll"><table><thead><tr>'
    + '<th>线路段</th><th style="text-align:left;">推荐电缆（根数×型号）</th>'
    + '<th>工作电流 I<br>(A)</th><th>单根电流 I/N<br>(A)</th><th>长度 L<br>(km)</th><th>cosφ</th>'
    + '<th>交流电阻 R<br>(Ω/km)</th><th>电抗 X<br>(Ω/km)</th>'
    + '<th>计算过程 Δu% = √3·(I/N)·L·(R·cosφ + X·sinφ) ÷ U × 100</th>'
    + '<th>Δu%<br>(%)</th><th>允许值<br>(%)</th><th>判定</th>'
    + '</tr></thead><tbody>';
  res.groups.forEach(g=>{
    g.rows.forEach(x=>{
      const rec = x.rec;
      const N1 = (rec && rec.N) ? rec.N : x.M;
      const I1 = x.I / N1, Lkm = x.L / 1000;
      let expr;
      if (!rec){
        expr = "该段暂无可用电缆数据";
      } else {
        expr = "1.7321 × " + fx(I1, 2) + " × " + fx(Lkm, 4)
             + " × (" + fx(rec.R, 4) + "×" + fx(cfg.cosphi, 2) + " + " + fx(rec.X, 4) + "×" + fx(sinphi, 3) + ")"
             + " ÷ " + fx(cfg.volt * 1000, 0) + " × 100 = " + fx(rec.du, 4);
      }
      html += '<tr>'
        + '<td>' + esc(x.seg) + '</td>'
        + '<td class="l">' + esc(hFmtCable(rec)) + '</td>'
        + '<td>' + fx(x.I, 2) + '</td>'
        + '<td>' + fx(I1, 2) + '</td>'
        + '<td>' + fx(Lkm, 4) + '</td>'
        + '<td>' + fx(cfg.cosphi, 2) + '</td>'
        + '<td>' + (rec ? fx(rec.R, 4) : "—") + '</td>'
        + '<td>' + (rec ? fx(rec.X, 4) : "—") + '</td>'
        + '<td class="expr">' + expr + '</td>'
        + '<td>' + (rec ? fx(rec.du, 3) : "—") + '</td>'
        + '<td>' + fx(cfg.dulim, 1) + (cfg.duLimBy === "输入值" ? "（输入）" : "") + '</td>'
        + '<td>' + (!rec ? "—" : (rec.okVd ? '<span class="tag ok">满足</span>' : '<span class="tag no">超限</span>')) + '</td>'
        + '</tr>';
    });
  });
  html += '</tbody></table></div>';

  /* 四、经济性比选（V2.0.1：原「三」顺延为「四」） */
  html += '<h2 class="blk">四、电缆技术经济比选 <span class="blk-tip">每段候选电缆按各自所需根数 N 计造价（满足载流量、热稳定与电压降者按造价最低推荐）</span></h2>';
  res.groups.forEach(g=>{
    html += '<h3 class="gh">' + esc(g.name) + ' · 比选明细</h3>';
    html += '<div class="tbl-scroll"><table><thead><tr>'
      + '<th>线路段</th><th>序号</th><th style="text-align:left;">电缆型号规格</th><th>导体</th><th>截面<br>(mm²)</th>'
      + '<th>校正后载流量<br>(A/根)</th><th>根数 N</th><th>N 根总载流量<br>(A)</th><th>载流量<br>校验</th>'
      + '<th>热稳定<br>校验</th><th>电压降<br>(%)</th><th>造价<br>(元)</th><th>结论</th>'
      + '</tr></thead><tbody>';
    g.rows.forEach(x=>{
      let list = x.cands.slice();
      list.sort((a,b)=>{
        if (a.feasible !== b.feasible) return a.feasible ? -1 : 1;
        if (a.cost !== null && b.cost !== null && a.cost !== b.cost) return a.cost - b.cost;
        return a.e.s - b.e.s;
      });
      if (list.length > H_TOPN){
        const keep = list.slice(0, H_TOPN);
        if (x.rec && keep.indexOf(x.rec) < 0) keep.push(x.rec);
        list = keep;
      }
      if (!list.length){
        html += '<tr><td>' + esc(x.seg) + '</td><td colspan="12" class="l">该电压等级下暂无电缆数据</td></tr>';
        return;
      }
      list.forEach((c, i)=>{
        const isRec = (x.rec && c === x.rec);
        html += '<tr>'
          + '<td>' + (i === 0 ? esc(x.seg) : "") + '</td>'
          + '<td>' + (i + 1) + '</td>'
          + '<td class="l">' + esc(c.e.name) + (isRec ? ' <span class="h-badge">推荐</span>' : "") + '</td>'
          + '<td>' + (MAT_LABEL[c.e.mat] || c.e.mat) + '</td>'
          + '<td>' + c.e.s + '</td>'
          + '<td>' + fx(c.corr, 1) + '</td>'
          + '<td>' + c.cnt + '</td>'
          + '<td>' + fx(c.tot, 1) + '</td>'
          + '<td>' + (c.okAmp ? '<span class="tag ok">满足</span>' : '<span class="tag no">不满足</span>') + '</td>'
          + '<td>' + (c.Ssc === null ? '<span class="tag na">—</span>' : (c.okSc ? '<span class="tag ok">满足</span>' : '<span class="tag no">不满足</span>')) + '</td>'
          + '<td>' + fx(c.du, 2) + '</td>'
          + '<td>' + (c.cost !== null ? fx(c.cost, 0) : "—") + '</td>'
          + '<td>' + (isRec ? '<span class="tag ok">推荐方案</span>' : (c.feasible ? '<span class="tag grey">可行</span>' : '<span class="tag na">不可行</span>')) + '</td>'
          + '</tr>';
      });
    });
    html += '</tbody></table></div>';
  });

  /* 五、数据来源与假定（V2.0.1 第 5 条：打印报告不显示本项，标题与正文同加 p-hide） */
  html += '<h2 class="blk p-hide">五、数据来源与假定</h2>';
  html += '<div class="note p-hide" id="hSrcNote">'
    + '① <b>计算依据</b>：GB 50217-2018《电力工程电缆设计标准》附录 C（持续允许载流量）与附录 D（敷设条件校正系数），'
    + '本模块不引用 GB/T 16895.6 的任何资料。<br>'
    + '② <b>校正系数</b>：温度校正按 D.0.2 公式（θ<sub>m</sub> = ' + H_THETA + '℃）；土壤热阻校正按表 D.0.3'
    + '（' + H_RHO_TBL.map(x=>x[0] + "→" + x[1]).join("、") + '，基准 1.2 K·m/W）；'
    + '并联敷设校正按表 D.0.4（土壤中，净距 100 / 200 / 300 mm）、表 D.0.5（空气中，S = d / 2d / 3d）、表 D.0.6（桥架中，梯架 / 托盘 1~4 层无间距）。<br>'
    + '③ <b>原始载流量</b>由本模块「电缆设置」中的「空气中 / 土壤中」两列取值（基准：空气中 40℃、土壤中 25℃ 且热阻系数 1.2 K·m/W）；'
    + '桥架中敷设按空气中载流量计入表 D.0.6 的桥架校正。<br>'
    + '④ <b>热稳定最小截面</b>：按 GB 50217-2018 附录 E 计算 —— S ≥ 100·√Q ÷ (C·N)（Q = I<sub>k</sub>²·t），'
    + 'C = √( q·J·ln((1+α(θ<sub>m</sub>−20))/(1+α(θ<sub>p</sub>−20))) ÷ (α·k·ρ) ) ÷ η；'
    + '取 θ<sub>m</sub> = ' + SC_TM + '℃、θ<sub>p</sub> = θ<sub>H</sub>、k = ' + SC_K + '、η = ' + SC_ETA.toFixed(2)
    + '（q、α、ρ 按导体材质取附录 E 表值），按电缆最高允许温度 ' + THETA_DEFAULT + '℃ 计算得'
    + ' 铜芯 C = ' + fx(scFactor("Cu", THETA_DEFAULT), 2) + '、铝芯 C = ' + fx(scFactor("Al", THETA_DEFAULT), 2)
    + '（电缆设置表格不再单列 C，一律按上式取值）。N 为该段计算所需并联根数（每根分担 I<sub>k</sub>/N）。<br>'
    + '⑤ <b>电压降</b> Δu% = √3·(I/N)·L·(R·cosφ + X·sinφ) / U × 100：L 为电缆长度（km），'
    + 'R 按导体交流电阻（默认 90℃ 电阻率 铜 ' + R90.Cu + ' / 铝 ' + R90.Al + ' Ω·mm²/km，按截面换算），'
    + '可在电缆设置「补充参数」中逐条录入实测值；X 未录入时按多芯 ' + X_DEFAULT.multi + ' Ω/km、单芯 ' + X_DEFAULT.single + ' Ω/km 取值。'
    + '电压降允许值：可在「通用参数」中填写自定义允许值（填了就按输入值判定，并在 3.2 表标注「输入」）；'
    + '未填写时按 35 kV 及以上 ' + H_DULIM_HI + '%、20 kV 及以下 ' + H_DULIM_LO + '% 判定，超出即判为不满足。<br>'
    + '⑥ <b>经济性比选</b>：造价 = 综合单价（材料 + 安装）× 电缆根数 N × 电缆长度（单芯电缆按 3 根一组计）；'
    + '仅在同时满足载流量、热稳定与电压降的候选方案中比选，未录入单价时按截面最小推荐。<br>'
    + '⑦ <b>并联敷设根数 M 与并联根数 N</b>：M 为各段录入值，<b>只用于查取并联敷设校正系数 K<sub>c</sub></b>，不代表本回路实际电缆根数；'
    + 'N 为同时满足载流量、热稳定与电压降所需的实际并联根数（自载流量所需根数起逐根递增，取最小可行值；电缆型号按「N×（型号）」给出）。'
    + '<b>工程上仅考虑单根或 ' + H_N_MAX + ' 根并联</b>：若需超过 ' + H_N_MAX + ' 根才满足，该型号即判为不可行，应改用更大截面。'
    + '</div>';
  $("hResult").innerHTML = html;
}
function hRenderError(msg){
  const el = $("hErrMsg");
  el.className = "msg err";
  el.textContent = msg;
}
/* ---- 开始计算 ---- */
function runH(silent){
  const errEl = $("hErrMsg");
  try{
    if (errEl){ errEl.className = "msg"; errEl.textContent = ""; }
    const cfg = hReadCfg();
    const res = hCalcAll(cfg);
    HRES = res;
    hRenderResults(res);
    $("hResult").classList.remove("hidden");
    const tip = $("hInitTip"); if (tip) tip.classList.add("hidden");
    const n = res.groups.reduce((a, g)=> a + g.rows.length, 0);
    $("hHdTip").textContent = "共 " + res.groups.length + " 组 / " + n + " 段线路 · 计算依据 GB 50217-2018";
    return res;
  }catch(e){
    if (silent) return null;
    hRenderError(e.message || String(e));
    return null;
  }
}
function resetH(){
  invalidateResult("m2");
  $("hProjName").value = "";
  $("hCode").value = "";
  $("hVolt").value = "35";
  $("hCosphi").value = "1";
  $("hIk").value = "";
  $("hTk").value = "0.15";
  $("hTAir").value = "40";
  $("hTSoil").value = "25";
  $("hRho").value = "1.5";        /* V2.0.1 第 2 条：土壤热阻系数默认值改为 1.5 */
  if ($("hDuLim")) $("hDuLim").value = "";   /* V2.0.6 第 5 条：留空表示按电压等级取默认限值 */
  if ($("hPrefSingle")) $("hPrefSingle").checked = true;   /* V2.0.7 第 4 条：恢复默认勾选 */
  HGROUPS = hDefaultGroups();
  renderHGroups();
  updateHRhoHint();
  $("hResult").classList.add("hidden");
  $("hInitTip").classList.remove("hidden");
}
function onHVoltChange(){ updateHRhoHint(); }
/* V2.0.1 第 2 条：土壤热阻系数输入框下方的小字说明已删除，
   本函数保留为兼容入口（元素不存在时直接返回） */
function updateHRhoHint(){
  const el = $("hRhoHint");
  if (!el) return;
  const f = hRhoKc(parseFloat($("hRho").value));
  el.textContent = "基准 " + H_BASE.rho + " K·m/W；当前取值对应校正系数：" + f.toFixed(2) + "（表 D.0.3）";
}
/* 当前模块的报告标题 / 结果容器（打印使用） */
function activeResultId(){
  if (curMod === "m2") return "hResult";
  if (curMod === "m3") return "qResult";
  return "result";
}
function activeReportSub(){
  if (curMod === "m2") return "高压电缆选型报告";
  if (curMod === "m3") return "风电场无功补偿计算报告";
  return "风机至箱变间电缆选型报告";
}
function activeProjName(){
  if (curMod === "m2") return String($("hProjName").value || "").trim();
  if (curMod === "m3"){ const el = $("qProjName"); return el ? String(el.value || "").trim() : ""; }
  return projName();
}

/* =========================================================================
   第十六部分（附）：电缆设置弹窗的模块二支持
   —— 与模块一的电缆设置分开且独立（数据存 LIBS.m2），功能与模块一一致
   ========================================================================= */
let CABMOD = "m1";                                 /* 当前电缆设置所属模块：m1 / m2 */
/* 模块二（高压电缆）可选型号与截面系列 */
const HV_TYPES = ["ZC-YJV22","ZC-YJV23","ZC-YJV","ZC-YJLV22","ZC-YJLV23","ZC-YJLV"];
const HV_NOMINAL = [35,50,70,95,120,150,185,240,300,400,500,630,800,1000,1200];
/* 模块二型号命名：型号-电压标识-芯数×截面（如 ZC-YJLV22-26/35kV-3×300mm²） */
function hvNameOf(type, u, core, s){ return type + "-" + (H_ULABEL[String(u)] || (u + " kV")) + "-" + core + "×" + s + "mm²"; }
/* 由电压标识（26/35kV、8.7/10kV、64/110kV、127/220kV）反推电压等级数值 */
function uValFromLabel(txt){
  const t = String(txt || "");
  const m = t.match(/(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*kv/i) || t.match(/(\d+(?:\.\d+)?)\s*kv/i);
  if (!m) return "";
  const v = parseFloat(m[m.length - 1]);
  const hit = H_U_OPTS.find(o => Math.abs(parseFloat(o[0]) - v) < 1e-6);
  return hit ? hit[0] : "";
}
/* 按当前模块切换电缆设置弹窗的标题、基准条件、添加栏与表头口径 */
function applyCableSkin(){
  const m3 = (CABMOD === "m3");
  const m2 = (CABMOD === "m2" || m3);
  const modal = $("cableModal");
  if (!modal) return;
  const hd = modal.querySelector(".modal-head b");
  if (hd) hd.textContent = m3 ? "电缆设置 · 模块三（无功补偿 · 与模块二共用电缆库）"
                              : (m2 ? "电缆设置 · 模块二（高压电缆 10 ~ 220kV）" : "电缆设置 · 模块一（1.8/3kV）");
  const hint = modal.querySelector(".modal-head .hint");
  if (hint) hint.textContent = m3
    ? "载流量单位 A · 单价单位 元/m · 总价 = 材料单价 + 安装单价（自动计算）· 本模块与模块二共用同一电缆库：型号与参数完全一致、双向同步，表格列结构与列宽亦与模块二一致；但「参与计算」勾选与筛选相互独立"
    : (m2
      ? "载流量单位 A · 单价单位 元/m · 总价 = 材料单价 + 安装单价（自动计算）· 载流量基准：空气中 40℃、土壤中 25℃ 且热阻系数 1.2 K·m/W（GB 50217-2018 附录 C）· 本模块数据与模块一相互独立"
      : "载流量单位 A · 单价单位 元/m · 总价 = 材料单价 + 安装单价（自动计算）· 同一型号的铜芯 / 铝芯分别建行，无对应数据可留空");
  const bc = modal.querySelector(".base-cond");
  if (bc) bc.textContent = m3
    ? "基准条件：空气中 40℃，土壤中 25℃，热阻系数 1.2 K·m/W（与模块二一致）"
    : (m2
      ? "基准条件：空气中 40℃，土壤中 25℃，热阻系数 1.2 K·m/W（GB 50217-2018 附录 C；桥架中敷设按空气中载流量计）"
      : "基准条件：空气环境 30℃，土壤环境 20℃，热阻系数 2.5 K·m/W");
  /* —— 添加栏：型号 —— */
  const at = $("addType");
  if (at){
    const want = m2 ? "m2" : "m1";
    if (at.dataset.skin !== want){
      const list = ["ZC-YJV22","ZC-YJY23","ZC-YJLV22","ZC-YJLY23"];   /* V2.0.7 第 1 条：模块二与模块一型号下拉一致 */
      at.innerHTML = list.map(t => '<option value="' + t + '">' + t + (matOf(t) === "Al" ? "（铝芯）" : "（铜芯）") + '</option>').join("")
        + '<option value="' + CB_CUSTOM + '">✎ 自定义（手动输入型号）</option>';
      at.dataset.skin = want;
    }
  }
  onAddTypeChange();
  /* —— 添加栏：电压等级（模块一固定 1.8/3kV；模块二下拉 10 ~ 220kV）—— */
  const av = $("addVolt"), avf = $("addVoltFix");
  if (av && avf){
    if (m2){
      if (av.dataset.skin !== "m2"){
        av.innerHTML = H_U_OPTS.map(o => '<option value="' + o[0] + '">' + o[1] + '</option>').join("");
        av.dataset.skin = "m2";
      }
      const hv = $("hVolt") ? String($("hVolt").value) : "35";
      av.value = H_U_OPTS.some(o => o[0] === hv) ? hv : "35";
      av.classList.remove("hidden"); avf.classList.add("hidden");
    } else {
      av.classList.add("hidden"); avf.classList.remove("hidden");
    }
  }
  /* —— 添加栏：芯数 —— */
  const cs = $("addCore");
  if (cs){
    const want = m2 ? "m2" : "m1";
    if (cs.dataset.skin !== want){
      cs.innerHTML = m2
        ? '<option value="3" selected>3</option><option value="1">1</option>'
        : '<option value="3" selected>3</option><option value="4">4</option><option value="1">1</option>';
      cs.dataset.skin = want;
    }
  }
  /* —— 添加栏：标称截面系列 —— */
  const sec = $("addSec");
  if (sec){
    const list = m2 ? HV_NOMINAL : NOMINAL;
    const cur = parseFloat(sec.value);
    sec.innerHTML = list.map(x => '<option value="' + x + '">' + x + ' mm²</option>').join("");
    sec.value = (list.indexOf(cur) >= 0) ? String(cur) : (list.indexOf(240) >= 0 ? "240" : String(list[0]));
  }
}

/* ---- V2.0.6 第 1 条：弹窗滚轮滚动隔离 ----
   鼠标位于弹窗内滚动时只滚弹窗内容，到顶 / 到底也不再带动身后页面滚动；
   鼠标位于弹窗之外（遮罩或计算页面）滚动时只滚页面，弹窗内容不跟随。
   最小化状态下遮罩不拦截鼠标（pointer-events:none），页面可正常滚动，
   悬浮条区域内的滚动仍由本守卫拦截，不会把页面带着滚。 */
function nearestScroller(node, bound){
  let el = node;
  while (el && el.nodeType === 1 && el !== bound.parentNode){
    const st = window.getComputedStyle(el);
    if ((st.overflowY === "auto" || st.overflowY === "scroll")
        && el.scrollHeight > el.clientHeight + 1) return el;
    if (el === bound) break;
    el = el.parentNode;
  }
  return null;
}
function installWheelGuard(mask){
  if (!mask || mask.dataset.wheelGuard === "1") return;
  mask.dataset.wheelGuard = "1";
  mask.addEventListener("wheel", function(e){
    const box = mask.querySelector(".modal");
    if (!box || !box.contains(e.target)) return;   /* 弹窗外：交给页面正常滚动 */
    const sc = nearestScroller(e.target, box);
    if (sc){
      sc.scrollTop += e.deltaY;
      if (e.deltaX) sc.scrollLeft += e.deltaX;
    }
    /* 弹窗内一律阻止默认滚动：无可用滚动条时页面同样不跟随 */
    e.preventDefault();
    e.stopPropagation();
  }, {passive:false});
}

/* ---------------- 第十五部分：初始化 ---------------- */
function initEvents(){
  $("cableModal").addEventListener("click", function(e){ if (e.target === this) closeCable(); });
  $("wxModal").addEventListener("click", function(e){ if (e.target === this) closeWx(); });
  /* 工程名称：随输入实时刷新结果区与打印报告中的显示（V1.4.4 第 2 条） */
  $("projName").addEventListener("input", renderProj);
  /* 模块二工程名称（V2.0.1）：同样实时刷新打印报告标题 */
  if ($("hProjName")) $("hProjName").addEventListener("input", renderProj);
  /* 考虑地线：勾选后地线数量方可编辑（V1.4.5 第 3 条） */
  $("grdOn").addEventListener("change", function(){ $("grdN").disabled = !this.checked; });
  ["cableModal","wxModal","kcModal"].forEach(id => installWheelGuard($(id)));
  window.addEventListener("resize", syncStickyHead);
  window.addEventListener("resize", syncHeaderSticky);
}
function init(){
  loadStore();
  try{ const u = localStorage.getItem(LS_UI); if (u && MODULES.some(m=>m.k === u)) curMod = u; }catch(e){}
  LIB = LIBS[curMod] || LIBS.m1;
  NOMINAL.forEach(s => $("addSec").add(new Option(s + " mm²", s)));
  $("addSec").value = "240";
  buildCondBox();
  initCondEvents();
  initEvents();
  initWx();
  bindImport();
  bindHGrpImport();   /* V1.0.2 修订二：线路分组 Excel 导入 */
  buildModBar();
  MODULES.forEach(m=> $("mod_"+m.k).classList.toggle("hidden", m.k !== curMod));
  /* 模块二（V2.0.1）：线路分组表与土壤热阻系数提示初始化，并按当前模块刷新报告标题 */
  if (!HGROUPS.length) HGROUPS = hDefaultGroups();
  renderHGroups();
  try{ qInit(); }catch(e){}              /* 模块三：无功补偿计算（V1.0） */
  updateHRhoHint();
  renderProj();
  try{ syncHeaderSticky(); }catch(e){}    /* V2.0.7 第 5 条：页头三段 sticky 高度测量（buildModBar 之后） */
  try{ syncPageSize(); }catch(e){}        /* 打印纸张方向与当前模块一致（V2.0.1 第 5 条） */
}
/* =========================================================================
   第十六部分（附二）：模块三 · 无功补偿计算（V1.0 新增）
   —— 与模块一 / 模块二完全独立：不共用任何输入，不影响其计算结果
   计算依据：《风电场接入电力系统技术规定》GB/T 19963-2011 第 7.2 条；
             变压器 Γ 型等值电路、线路 π 型等值电路（参考《风电场无功补偿计算书》）
   公式（与《无功补偿计算表》一致）：
     变压器电抗      X = U²/S_N × u_k%/100 × 10³   （S_N 以 kVA 计）
                     X = U²/S_N × u_k%/100         （S_N 以 MVA 计）
     变压器负载无功  ΔQ_L = N × (S/S_N)² × u_k%/100 × S_N
     变压器空载无功  ΔQ_0 = N × i_0%/100 × S_N
     线路感性无功    ΔQ_L = 3·I²·X = (P/U)² × ω × l × L      （L 单位 mH/km）
     线路容性无功    ΔQ_C = ω × C × l × U²                   （C 单位 μF/km）
     送出线路按规程只计入其感性无功与充电功率的一半
   ========================================================================= */
const Q_W = 2 * Math.PI * 50;                    /* 角频率 ω = 314.159 rad/s（50 Hz） */
const Q_MARK = ["①","②","③","④","⑤","⑥"];
const Q_CUSTOM = "__custom__";                   /* 「线路型号」下拉中的「自定义」选项值（架空线） */
const Q_KIND_DEF = [
  {k:"box",  name:"箱变",     hint:"每行一种型号：容量、阻抗电压、励磁电流按铭牌填写，数量为台数"},
  {k:"coll", name:"集电线路", hint:"每行一段线路（一回）：可选「⚙ 电缆设置」中勾选「计算」的电缆（自动填充电抗 / 电容），架空线请选「自定义」后手动填写；也可「⤓ 从模块二复制」起点 / 终点 / 容量 / 长度与线路型号"},
  {k:"main", name:"主变",     hint:"每行一台（组）主变：满载时通过容量按额定容量计"},
  {k:"out",  name:"送出线路", hint:"每行一条送出线路（一回），填写线路型号；按规程只补偿其感性无功与充电功率的一半"}
];
const Q_FIELDS = {
  box: [
    {f:"s",  t:"功率<br>(kW)", w:"16%"},
    {f:"sn", t:"箱变容量<br>(kVA)",    w:"17%"},
    {f:"uk", t:"阻抗电压<br>(%)",      w:"15%"},
    {f:"i0", t:"励磁电流<br>(%)",      w:"15%"},
    {f:"n",  t:"数量<br>(台)",         w:"14%"},
    {f:"u",  t:"高压侧电压<br>(kV)",   w:"17%", ph:"36.75"}
  ],
  coll: [
    {f:"from", t:"起点", w:"12%", txt:true},
    {f:"to",   t:"终点", w:"12%", txt:true},
    {f:"cap",  t:"容量<br>(MW)", w:"12%"},
    {f:"len",  t:"长度<br>(km)", w:"12%"},
    {f:"name", t:"线路型号", w:"26%", sel:true},
    {f:"L",    t:"单位长度电抗<br>(mH/km)", w:"13%"},
    {f:"C",    t:"单位长度电容<br>(μF/km)", w:"13%"}
  ],
  main: [
    {f:"sn", t:"主变容量<br>(MVA)",  w:"20%"},
    {f:"u",  t:"高压侧电压<br>(kV)", w:"20%", ph:"115"},
    {f:"uk", t:"阻抗电压<br>(%)",    w:"18%"},
    {f:"i0", t:"励磁电流<br>(%)",    w:"18%"},
    {f:"n",  t:"数量<br>(台)",       w:"16%"}
  ],
  out: [
    {f:"p",    t:"输送功率<br>(MW)",         w:"20%"},
    {f:"len",  t:"长度<br>(km)",             w:"17%"},
    {f:"name", t:"线路型号",                 w:"25%", txt:true, ph:"如 LGJ-240/30"},
    {f:"L",    t:"单位长度电感<br>(mH/km)",  w:"19%"},
    {f:"C",    t:"单位长度电容<br>(μF/km)",  w:"19%"}
  ]
};
let QKINDS = ["box", "coll", "main", "out"];      /* 当前显示的类别（可删除 / 恢复） */
let QRES = null;                                  /* 最近一次计算结果 */
let _qseq = 0;
function qId(p){ _qseq += 1; return p + Date.now().toString(36) + "_" + _qseq; }
function qNum(v){
  if (v === "" || v === null || v === undefined) return null;
  const n = parseFloat(v);
  return isFinite(n) ? n : null;
}
/* V1.0.2：集电线路「容量」—— 旧工程文件沿用「输送功率」字段 p，此处统一取值 */
function qCollCap(r){
  return (r.cap === undefined || r.cap === null || r.cap === "")
    ? (r.p === undefined || r.p === null ? "" : r.p) : r.cap;
}
/* V1.0.2：集电线路数据行结构升级（新增 起点 / 终点 / 容量），旧工程文件载入时自动迁移 */
function qNormalizeColl(){
  if (!Array.isArray(Q.coll)){ Q.coll = []; return; }
  Q.coll.forEach(function(r){
    if (!r) return;
    if (!r.id) r.id = qId("c");
    if (r.from === undefined || r.from === null) r.from = "";
    if (r.to === undefined || r.to === null) r.to = "";
    if (r.cap === undefined || r.cap === null) r.cap = (r.p === undefined || r.p === null) ? "" : r.p;
    if (r.nameTxt === undefined || r.nameTxt === null) r.nameTxt = "";
    if (r.custom === undefined || r.custom === null) r.custom = false;
  });
}
/* V1.0.2 修订：送出线路新增「线路型号」列，旧工程文件载入时补空值 */
function qNormalizeOut(){
  if (!Array.isArray(Q.out)){ Q.out = []; return; }
  Q.out.forEach(function(r){ if (r && (r.name === undefined || r.name === null)) r.name = ""; });
}
function qDef(){
  return {
    u: {coll:"", out:""},                         /* 电压（kV）：不预置默认值，仅灰色提示 36.75 / 115 */
    margin: "0",                                  /* 配置裕量（%），仅用于结论区的建议容量 */
    box:  [{id:qId("b"), s:"", sn:"", uk:"", i0:"", n:"", u:""}],
    coll: [{id:qId("c"), from:"", to:"", cap:"", len:"", name:"", nameTxt:"", custom:false, L:"", C:""}],
    main: [{id:qId("m"), sn:"", u:"", uk:"", i0:"", n:""}],
    out:  [{id:qId("o"), p:"", len:"", name:"", L:"", C:""}]
  };
}
let Q = qDef();

/* ---- 电缆下拉（V1.0.2）：取自模块二电缆库中、本模块（模块三）勾选「计算」的电缆 ----
   —— 模块三与模块二共用同一电缆库（参数双向同步），但「计算」勾选彼此独立（模块三用 use3）。 */
function qCableList(){
  const out = [], seen = {};
  const arr = (typeof LIBS !== "undefined" && LIBS && Array.isArray(LIBS.m2)) ? LIBS.m2 : [];
  arr.forEach(function(e){
    if (!e || e.use3 === false) return;
    const nm = String(e.name || "").trim();
    if (!nm || seen[nm]) return;
    seen[nm] = 1;
    out.push({name:nm, x:xOf(e), c:e.c});
  });
  return out;
}
/* 按型号取模块二电缆库中的条目（不受「计算」勾选限制，供自动填充参数用） */
function qCableByName(nm){
  const arr = (typeof LIBS !== "undefined" && LIBS && Array.isArray(LIBS.m2)) ? LIBS.m2 : [];
  const want = String(nm === undefined || nm === null ? "" : nm).trim();
  if (!want) return null;
  return arr.find(function(e){ return e && String(e.name || "").trim() === want; }) || null;
}
function qCableOptions(cur){
  const list = qCableList();
  const name = String(cur === undefined || cur === null ? "" : cur);
  const has = list.some(function(o){ return o.name === name; });
  let t = '<option value="">— 请选择 —</option>';
  if (name && !has) t += '<option value="' + esc(name) + '" selected>' + esc(name) + '（未勾选「计算」）</option>';
  if (!list.length) t += '<option value="" disabled>（电缆设置中暂无勾选「计算」的电缆）</option>';
  list.forEach(function(o){
    t += '<option value="' + esc(o.name) + '"' + (name === o.name ? " selected" : "") + '>' + esc(o.name) + '</option>';
  });
  t += '<option value="' + Q_CUSTOM + '">自定义（手动填写电抗 / 电容）</option>';
  return t;
}
/* 线路型号显示值：选「自定义」时取手填文本（手填留空则显示「自定义」） */
function qModelName(r){
  if (!r) return "";
  const nm = String(r.name || "").trim();
  if (nm && nm !== Q_CUSTOM) return nm;
  const tx = String(r.nameTxt || "").trim();
  return tx || (r.custom ? "自定义" : "");
}
/* 单位长度电抗 Ω/km → 电感 mH/km：L = X / ω × 1000 */
function qXtoL(x){
  const v = qNum(x);
  return (v === null || v <= 0) ? "" : String(+(v * 1000 / Q_W).toFixed(4));
}

/* ---- 类别与数据行渲染 ---- */
function qRenderKinds(){
  const box = $("qKinds");
  if (!box) return;
  let order = 0, html = "";
  QKINDS.forEach(function(k){
    const def = Q_KIND_DEF.find(d => d.k === k);
    if (!def) return;
    const mk = Q_MARK[order] || String(order + 1);
    order += 1;
    html += qKindHtml(def, mk);
  });
  box.innerHTML = html || '<div class="empty-tip">四个类别均已删除。<br>可点击下方按钮恢复需要计算的类别。</div>';
  qRenderKindBar();
}
function qKindHtml(def, mark){
  const rows = Q[def.k] || [];
  const fields = Q_FIELDS[def.k];
  let t = '<div class="hgrp" data-k="' + def.k + '">'
    + '<div class="hgrp-hd">'
    + '<b style="font-size:13px; color:var(--brand-d);">' + mark + "　" + def.name + '</b>'
    + '<span class="hint">' + def.hint + '</span>'
    + '<span class="sp"></span>';
  if (def.k === "coll" || def.k === "out"){
    const uv = (Q.u && Q.u[def.k] !== undefined) ? Q.u[def.k] : "";
    const ulab = (def.k === "coll") ? "电压（kV）" : "线路电压（kV）";
    const uph = (def.k === "coll") ? "36.75" : "115";
    t += '<label style="display:flex; align-items:center; gap:6px; font-size:11.5px; color:#475569;"'
      + ' title="不预置默认值：填写后本类别数据才参与计算">' + ulab
      + '<input type="number" step="any" placeholder="' + uph + '" style="width:80px; padding:4px 6px; border:1px solid var(--line); border-radius:7px; font-size:12.5px;"'
      + ' value="' + esc(uv) + '" data-input="qSetU" data-p0="' + esc(def.k) + '" data-p1="@value">'
      + '</label>';
  }
  if (def.k === "coll"){
    t += '<button class="mini copy" data-click="qCopyFromM2" title="把模块二「线路分组」的起点 / 终点 / 容量 / 长度（及计算结果中的线路型号、电抗 / 电容）复制到本表">⤓ 从模块二复制</button>';
  }
  t += '<button class="mini" data-click="qAddRow" data-p0="' + esc(def.k) + '">＋ 添加行</button>'
    + '<button class="mini danger" data-click="qDelKind" data-p0="' + esc(def.k) + '">删除类别</button>'
    + '</div>'
    + '<div class="tbl-scroll"><table class="h-tbl"><colgroup>';
  fields.forEach(f => t += '<col style="width:' + f.w + '">');
  t += '<col style="width:118px"></colgroup><thead><tr>';
  fields.forEach(f => t += '<th>' + f.t + '</th>');
  t += '<th>操作</th></tr></thead><tbody>';
  if (!rows.length){
    t += '<tr><td colspan="' + (fields.length + 1) + '" style="text-align:center; color:#94a3b8; font-size:12.5px; padding:14px 8px;">'
      + '该类别暂无数据行：可留空（不参与计算），也可点击「＋ 添加行」录入。</td></tr>';
  }
  rows.forEach(function(r){
    t += '<tr>';
    fields.forEach(function(f){
      const v = (r[f.f] === undefined || r[f.f] === null) ? "" : r[f.f];
      if (f.sel){
        if (r.custom){
          /* 选「自定义」→ 线路型号改为手填文本，并提供按钮改回下拉选择 */
          t += '<td><div class="cus-wrap">'
            + '<input type="text" value="' + esc(r.nameTxt || "") + '" placeholder="填写线路型号"'
            + ' data-input="qSetRow" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '" data-p2="nameTxt" data-p3="@value">'
            + '<button class="mini" title="改回从「电缆设置」中选择电缆"'
            + ' data-click="qSetCustom" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '" data-p2="@false">▾</button>'
            + '</div></td>';
        } else {
          t += '<td><select data-change="qSetRow" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '" data-p2="name" data-p3="@value">'
            + qCableOptions(r.name) + '</select></td>';
        }
      } else if (f.txt){
        t += '<td><input type="text" value="' + esc(v) + '"'
          + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '')
          + ' data-input="qSetRow" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '" data-p2="' + esc(f.f) + '" data-p3="@value"></td>';
      } else {
        t += '<td><input type="number" step="any" value="' + esc(v) + '"'
          + (f.ph ? ' placeholder="' + esc(f.ph) + '"' : '')
          + ' data-input="qSetRow" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '" data-p2="' + esc(f.f) + '" data-p3="@value"></td>';
      }
    });
    t += '<td class="rowops">'
      + '<button title="在该行上方插入一行" data-click="qAddRow" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '" data-p2="before">＋↑</button>'
      + '<button title="在该行下方插入一行" data-click="qAddRow" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '" data-p2="after">＋↓</button>'
      + '<button class="dl" title="删除该行" data-click="qDelRow" data-p0="' + esc(def.k) + '" data-p1="' + esc(r.id) + '">✕</button></td>';
    t += '</tr>';
  });
  t += '</tbody></table></div></div>';
  return t;
}
function qRenderKindBar(){
  const bar = $("qKindBar");
  if (!bar) return;
  const gone = Q_KIND_DEF.filter(d => QKINDS.indexOf(d.k) < 0);
  bar.innerHTML = gone.length
    ? '<span class="hint">已删除的类别：</span>'
      + gone.map(d => '<button class="mini" data-click="qAddKind" data-p0="' + esc(d.k) + '">＋ 恢复「' + d.name + '」</button>').join("")
    : "";
}
/* ---- 行 / 类别操作 ---- */
function qNewRow(k){
  if (k === "box")  return {id:qId("b"), s:"", sn:"", uk:"", i0:"", n:"", u:""};
  if (k === "coll") return {id:qId("c"), from:"", to:"", cap:"", len:"", name:"", nameTxt:"", custom:false, L:"", C:""};
  if (k === "main") return {id:qId("m"), sn:"", u:"", uk:"", i0:"", n:""};
  return {id:qId("o"), p:"", len:"", name:"", L:"", C:""};
}
/* V1.0.2：refId 为空 → 追加到最下方；指定 refId 时按 where 在该行上 / 下方插入一行 */
function qAddRow(k, refId, where){
  if (!Array.isArray(Q[k])) Q[k] = [];
  const nr = qNewRow(k);
  if (refId){
    const i = Q[k].findIndex(x => x.id === refId);
    if (i >= 0){ Q[k].splice(where === "before" ? i : i + 1, 0, nr); qRenderKinds(); return; }
  }
  Q[k].push(nr);
  qRenderKinds();
}
function qDelRow(k, rid){ Q[k] = (Q[k] || []).filter(r => r.id !== rid); qRenderKinds(); }
function qDelKind(k){
  const def = Q_KIND_DEF.find(d => d.k === k) || {name:k};
  if (!confirm("确定删除「" + def.name + "」类别吗？该类别下的全部数据行将一并移除（可随时恢复）。")) return;
  QKINDS = QKINDS.filter(x => x !== k);
  qRenderKinds();
}
function qAddKind(k){
  if (QKINDS.indexOf(k) >= 0) return;
  QKINDS = Q_KIND_DEF.map(d => d.k).filter(x => x === k || QKINDS.indexOf(x) >= 0);
  qRenderKinds();
}
function qSetU(k, v){ if (!Q.u) Q.u = {}; Q.u[k] = v; }
/* V1.0.2：从模块二「线路分组」一键复制集电线路数据 ——
   起点 / 终点 / 容量 / 长度 直接取自模块二的录入行（长度 m → km）；
   线路型号取模块二最近一次「开始计算」的推荐结果，并按电缆设置中的参数自动填充
   单位长度电抗（mH/km）与单位长度电容（μF/km）；模块二未计算或该段无推荐电缆时留空，
   并弹出未复制的原因，由使用者在「⚙ 电缆设置」中筛选后于本表手动选择。 */
function qCopyFromM2(){
  if (!Array.isArray(HGROUPS) || !HGROUPS.length){
    alert("模块二「线路分组」中暂无线路数据。\n请先切换到模块二录入线路分组，再回到本模块复制。");
    return;
  }
  const calc = {};
  if (HRES && Array.isArray(HRES.groups)){
    HRES.groups.forEach(function(g){
      (g.rows || []).forEach(function(rr){
        if (rr && rr.row && rr.rec && rr.rec.e) calc[String(rr.row.id)] = String(rr.rec.e.name || "");
      });
    });
  }
  const src = [];
  HGROUPS.forEach(function(g){ (g.rows || []).forEach(function(r){ src.push(r); }); });
  if (!src.length){
    alert("模块二「线路分组」中暂无线路数据。\n请先切换到模块二录入线路分组，再回到本模块复制。");
    return;
  }
  const cur = (Q.coll || []).filter(function(r){ return r && (String(r.from || "").trim() || String(r.to || "").trim()
    || String(qCollCap(r)).trim() || String(r.name || "").trim()); });
  if (cur.length && !confirm("模块三「集电线路」已有 " + cur.length + " 行数据，复制将覆盖现有内容，是否继续？")) return;
  const hasCalc = Object.keys(calc).length > 0;
  const rows = [];
  let noModel = 0;
  src.forEach(function(r){
    const nm = calc[String(r.id)] || "";
    const lenM = qNum(r.len);
    const lenKm = (lenM === null) ? "" : String(+(lenM / 1000).toFixed(6));
    let L = "", C = "";
    if (nm){
      const o = qCableByName(nm);
      if (o){
        const lv = qXtoL(xOf(o));
        if (lv !== "") L = lv;
        const cv = qNum(o.c);
        if (cv !== null && cv > 0) C = String(cv);
      }
    } else {
      noModel++;
    }
    rows.push({id:qId("c"),
      from:(r.from === undefined || r.from === null) ? "" : String(r.from),
      to:(r.to === undefined || r.to === null) ? "" : String(r.to),
      cap:(r.cap === undefined || r.cap === null) ? "" : String(r.cap),
      len:lenKm, name:nm, nameTxt:"", custom:false, L:L, C:C});
  });
  Q.coll = rows;
  qRenderKinds();
  let msg = "已从模块二复制 " + rows.length + " 段线路（起点 / 终点 / 容量 / 长度，长度已由 m 换算为 km）。";
  if (noModel){
    msg += "\n\n其中 " + noModel + " 段未复制「线路型号 / 单位长度电抗 / 单位长度电容」，原因：\n"
         + (hasCalc ? "· 模块二的计算结果中，该段没有同时满足载流量、热稳定与电压降的推荐电缆（或该段未参与计算）。"
                    : "· 模块二尚未点击「开始计算」，其中只有录入的起点 / 终点 / 容量 / 长度。")
         + "\n请在「⚙ 电缆设置」中筛选电缆后，于本表手动选择线路型号；架空线请选「自定义」并手动填写电抗 / 电容。";
  }
  alert(msg);
}
function qSetRow(k, rid, f, v){
  const row = (Q[k] || []).find(x => x.id === rid);
  if (!row) return;
  row[f] = v;
  if (k === "coll" && f === "name"){
    if (v === Q_CUSTOM){
      /* 选「自定义」（架空线等）→ 线路型号改为手填文本，电抗 / 电容由使用者手动填写 */
      row.custom = true;
      if (row.nameTxt === undefined || row.nameTxt === null) row.nameTxt = "";
      row.name = "";
    } else {
      /* 选中电缆型号 → 自动填充单位长度电抗（Ω/km → mH/km）与单位长度电容（μF/km） */
      const o = qCableByName(v);
      if (o){
        const L = qXtoL(o.x);
        if (L !== "") row.L = L;
        const c = qNum(o.c);
        if (c !== null && c > 0) row.C = String(c);
      }
    }
    qRenderKinds();
  }
}
/* 在「下拉选择电缆」与「自定义手填型号」之间切换 */
function qSetCustom(k, rid, on){
  const row = (Q[k] || []).find(x => x.id === rid);
  if (!row) return;
  if (on){ row.custom = true; }
  else { row.custom = false; row.name = ""; row.nameTxt = ""; }
  qRenderKinds();
}
function qSetMarginUI(){
  const el = $("qMargin");
  if (el) el.value = (Q.margin === undefined || Q.margin === null || Q.margin === "") ? "0" : Q.margin;
}

/* V1.0.2 修订：电压不预置默认值（仅灰色提示），未填写时提示补填后再计算 */
function qVoltMissing(){
  const miss = [];
  const has = v => { const n = qNum(v); return (n !== null && n > 0); };
  (Q.box || []).forEach(function(r, i){
    const S = qNum(r.s), SN = qNum(r.sn), uk = qNum(r.uk), N = qNum(r.n);
    const will = !(S === null || SN === null || uk === null || N === null || SN <= 0 || N <= 0);
    if (will && !has(r.u)) miss.push("箱变第 " + (i + 1) + " 行「高压侧电压」");
  });
  (Q.main || []).forEach(function(r, i){
    const SN = qNum(r.sn), uk = qNum(r.uk), N = qNum(r.n);
    const will = !(SN === null || uk === null || N === null || SN <= 0 || N <= 0);
    if (will && !has(r.u)) miss.push("主变第 " + (i + 1) + " 行「高压侧电压」");
  });
  const collN = (Q.coll || []).filter(r => qNum(r.len) !== null && qNum(qCollCap(r)) !== null && qNum(r.len) > 0).length;
  if (collN && !has(Q.u && Q.u.coll)) miss.push("集电线路「电压」");
  const outN = (Q.out || []).filter(r => qNum(r.len) !== null && qNum(r.p) !== null && qNum(r.len) > 0).length;
  if (outN && !has(Q.u && Q.u.out)) miss.push("送出线路「线路电压」");
  return miss;
}

/* ---- 计算 ---- */
function qCalc(){
  const R = {box:[], coll:[], main:[], out:[]};
  const missU = qVoltMissing();
  if (missU.length) throw new Error("请填写以下电压后再计算（该类别的数据才参与计算）：" + missU.join("、") + "。");
  const Uc = qNum(Q.u && Q.u.coll);               /* 集电线路电压（kV） */
  const Uo = qNum(Q.u && Q.u.out);                /* 送出线路电压（kV） */

  /* 箱变：ΔQ_L = N×(S/S_N)²×u_k%/100×S_N（kvar）；ΔQ_0 = N×i_0%/100×S_N（kvar） */
  (Q.box || []).forEach(function(r){
    const S = qNum(r.s), SN = qNum(r.sn), uk = qNum(r.uk), i0 = qNum(r.i0), N = qNum(r.n), U = qNum(r.u);
    if (S === null || SN === null || uk === null || N === null || SN <= 0 || N <= 0) return;
    const X = (U !== null && U > 0) ? (U*U / (SN/1000) * uk/100) : null;
    const QL = N * Math.pow(S/SN, 2) * (uk/100) * SN;
    const Q0 = (i0 === null) ? 0 : N * (i0/100) * SN;
    R.box.push({r:r, X:X, QL:QL, Q0:Q0, Q:(QL+Q0)/1000});
  });

  /* 集电线路：每行一根电缆（一回） —— ΔQ_L = (P/U)²×ω×l×L（Mvar） */
  (Q.coll || []).forEach(function(r){
    const l = qNum(r.len), P = qNum(qCollCap(r)), L = qNum(r.L), C = qNum(r.C);
    if (l === null || P === null || l <= 0) return;
    const QL = Math.pow(P/Uc, 2) * Q_W * l * (L === null ? 0 : L/1000);
    const QC = (C === null) ? 0 : Uc*Uc * Q_W * l * C * 1e-6;
    R.coll.push({r:r, QL:QL, QC:QC, Q:QL-QC});
  });

  /* 主变：满载时通过容量按额定容量计 —— ΔQ_L = N×u_k%/100×S_N×1000（kvar） */
  (Q.main || []).forEach(function(r){
    const SN = qNum(r.sn), U = qNum(r.u), uk = qNum(r.uk), i0 = qNum(r.i0), N = qNum(r.n);
    if (SN === null || uk === null || N === null || SN <= 0 || N <= 0) return;
    const X = (U !== null && U > 0) ? (U*U/SN * uk/100) : null;
    const QL = N * (uk/100) * SN * 1000;
    const Q0 = (i0 === null) ? 0 : N * (i0/100) * SN * 1000;
    R.main.push({r:r, X:X, QL:QL, Q0:Q0, Q:(QL+Q0)/1000});
  });

  /* 送出线路：按规程只计入感性无功与充电功率的一半 */
  (Q.out || []).forEach(function(r){
    const l = qNum(r.len), P = qNum(r.p), L = qNum(r.L), C = qNum(r.C);
    if (l === null || P === null || l <= 0) return;
    const QL = Math.pow(P/Uo, 2) * Q_W * l * (L === null ? 0 : L/1000) * 0.5;
    const QC = (C === null) ? 0 : Uo*Uo * Q_W * l * C * 1e-6 * 0.5;
    R.out.push({r:r, QL:QL, QC:QC});
  });

  if (!R.box.length && !R.coll.length && !R.main.length && !R.out.length)
    throw new Error("请至少完整填写一类数据（箱变 / 集电线路 / 主变 / 送出线路）。");

  const sum = a => a.reduce((x, y)=> x + y, 0);
  const sBox = sum(R.box.map(x => x.Q)), sMain = sum(R.main.map(x => x.Q));
  const sCollL = sum(R.coll.map(x => x.QL)), sCollC = sum(R.coll.map(x => x.QC));
  const sOutL = sum(R.out.map(x => x.QL)), sOutC = sum(R.out.map(x => x.QC));
  return {
    R:R, Uc:Uc, Uo:Uo,
    sBox:sBox, sMain:sMain, sCollL:sCollL, sCollC:sCollC, sOutL:sOutL, sOutC:sOutC,
    totalL: sBox + sCollL + sMain + sOutL,
    totalC: sCollC + sOutC,
    nRows: R.box.length + R.coll.length + R.main.length + R.out.length
  };
}

/* ---- 结果渲染 ---- */
/* V1.0.2 修订二：模块三「计算结果」统一保留 6 位小数（四舍五入）
   —— qR6 先用 12 位小数字符串消除二进制尾差，再按「指数法」四舍五入
      （避免 v×1e6 的浮点误差把 .5 边界抹掉）；
      原 qF(v, d) 的 d 参数保留仅为兼容历史调用（实际小数位固定为 6）；
      非计算结果（线路电压、配置裕量%）另用 qU() / qI() 原样显示 */
function qR6(v){
  const n = Number(v);
  if (!isFinite(n)) return 0;
  const s2 = n.toFixed(12);
  const r2 = Number(Math.round(Number(s2 + "e6")) + "e-6");
  return isFinite(r2) ? r2 : Number(n.toFixed(6));
}
function qF(v, d){ return qR6(v).toFixed(6); }
function qU(v){ return (v === null || v === undefined || !isFinite(Number(v))) ? "\u2014" : String(+Number(v).toFixed(4)); }
function qI(v){ return String(Math.round(Number(v) || 0)); }
function qCell(v){ return (v === undefined || v === null || v === "") ? "—" : esc(String(v)); }
function qTbl(head, bodyRows, cols){
  let t = '<div class="tbl-scroll"><table><thead><tr>'
    + head.map(function(x){
        const o = (typeof x === "object") ? x : {t:x};
        return '<th' + (o.w ? ' style="width:' + o.w + '"' + (o.l ? '; text-align:left' : '') + '"' : (o.l ? ' style="text-align:left"' : '')) + '>' + o.t + '</th>';
      }).join("")
    + '</tr></thead><tbody>' + bodyRows + '</tbody></table></div>';
  return t;
}
function qRender(res){
  const margin = qNum(Q.margin) || 0;
  const subL = res.totalL * (1 + margin / 100);
  const subC = res.totalC * (1 + margin / 100);
  const h = [];
  h.push('<div class="proj-line hidden" id="qProjLine"></div>');

  h.push('<h2 class="blk">一、计算依据与说明</h2>');
  h.push('<div class="note">'
    + '依据《风电场接入电力系统技术规定》GB/T 19963-2011 第 7.2 条：风电场配置的<b>容性</b>无功容量，应能补偿风电场'
    + '满发时<b>箱变、集电线路、主变压器的感性无功</b>及<b>送出线路的一半感性无功</b>之和；配置的<b>感性</b>无功容量，'
    + '应能补偿风电场送出线路的<b>一半充电功率</b>及风电场自身的<b>容性无功</b>。'
    + '变压器采用 Γ 型等值电路，线路采用 π 型等值电路；角频率 ω = 314.159 rad/s（50 Hz）。'
    + '本模块与模块一、模块二相互独立；集电线路的电缆取自「⚙ 电缆设置」中勾选「计算」的电缆（参数可手动修改），'
    + '架空线请在「线路型号」中选择「自定义」后手动填写单位长度电抗与电容。'
    + '</div>');

  /* 二、箱变 */
  h.push('<h2 class="blk">二、箱变无功损耗 <span class="blk-tip">ΔQ<sub>L</sub> = N × (S/S<sub>N</sub>)² × u<sub>k</sub>% × S<sub>N</sub> （负载）　ΔQ<sub>0</sub> = N × i<sub>0</sub>% × S<sub>N</sub> （空载）</span></h2>');
  {
    const head = ["序号", "功率<br>(kW)", "箱变容量<br>(kVA)", "阻抗电压<br>(%)", "励磁电流<br>(%)",
                  "数量<br>(台)", "高压侧电压<br>(kV)", "电抗值<br>(Ω)", "负载无功损耗<br>(kvar)",
                  "空载无功损耗<br>(kvar)", "合计<br>(Mvar)"];
    let body = "";
    res.R.box.forEach(function(x, i){
      body += '<tr><td>' + (i + 1) + '</td><td>' + qCell(x.r.s) + '</td><td>' + qCell(x.r.sn) + '</td>'
        + '<td>' + qCell(x.r.uk) + '</td><td>' + qCell(x.r.i0) + '</td><td>' + qCell(x.r.n) + '</td>'
        + '<td>' + qCell(x.r.u) + '</td><td>' + (x.X === null ? "—" : qF(x.X, 3)) + '</td>'
        + '<td>' + qF(x.QL, 1) + '</td><td>' + qF(x.Q0, 1) + '</td><td>' + qF(x.Q, 3) + '</td></tr>';
    });
    if (res.R.box.length) body += '<tr class="hit"><td colspan="10" style="text-align:right;">箱变小计</td><td>' + qF(res.sBox, 3) + '</td></tr>';
    else body += '<tr><td colspan="11" style="color:#94a3b8;">未录入箱变数据（不参与计算）</td></tr>';
    h.push(qTbl(head, body));
  }

  /* 三、集电线路 */
  h.push('<h2 class="blk">三、集电线路无功损耗 <span class="blk-tip">每行一根电缆（一回）：ΔQ<sub>L</sub> = (P/U)² × ω × l × L　ΔQ<sub>C</sub> = ω × C × l × U²（P 取该行「容量」）</span></h2>');
  {
    const head = ["序号", "起点", "终点", "容量<br>(MW)", "长度<br>(km)", "线路型号",
                  "单位长度电抗<br>(mH/km)", "单位长度电容<br>(μF/km)", "感性无功<br>(Mvar)", "容性无功<br>(Mvar)"];
    let body = "";
    res.R.coll.forEach(function(x, i){
      body += '<tr><td>' + (i + 1) + '</td><td>' + qCell(x.r.from) + '</td><td>' + qCell(x.r.to) + '</td>'
        + '<td>' + qCell(qCollCap(x.r)) + '</td><td>' + qCell(x.r.len) + '</td>'
        + '<td class="l">' + qCell(qModelName(x.r)) + '</td>'
        + '<td>' + qCell(x.r.L) + '</td><td>' + qCell(x.r.C) + '</td>'
        + '<td>' + qF(x.QL, 3) + '</td><td>' + qF(x.QC, 3) + '</td></tr>';
    });
    if (res.R.coll.length) body += '<tr class="hit"><td colspan="8" style="text-align:right;">集电线路小计（线路电压 ' + qU(res.Uc) + ' kV）</td>'
      + '<td>' + qF(res.sCollL, 3) + '</td><td>' + qF(res.sCollC, 3) + '</td></tr>';
    else body += '<tr><td colspan="10" style="color:#94a3b8;">未录入集电线路数据（不参与计算）</td></tr>';
    h.push(qTbl(head, body));
  }

  /* 四、主变 */
  h.push('<h2 class="blk">四、主变无功损耗 <span class="blk-tip">ΔQ<sub>L</sub> = N × u<sub>k</sub>% × S<sub>N</sub> （满载）　ΔQ<sub>0</sub> = N × i<sub>0</sub>% × S<sub>N</sub></span></h2>');
  {
    const head = ["序号", "主变容量<br>(MVA)", "高压侧电压<br>(kV)", "阻抗电压<br>(%)", "励磁电流<br>(%)",
                  "数量<br>(台)", "电抗值<br>(Ω)", "负载无功损耗<br>(kvar)", "空载无功损耗<br>(kvar)", "合计<br>(Mvar)"];
    let body = "";
    res.R.main.forEach(function(x, i){
      body += '<tr><td>' + (i + 1) + '</td><td>' + qCell(x.r.sn) + '</td><td>' + qCell(x.r.u) + '</td>'
        + '<td>' + qCell(x.r.uk) + '</td><td>' + qCell(x.r.i0) + '</td><td>' + qCell(x.r.n) + '</td>'
        + '<td>' + (x.X === null ? "—" : qF(x.X, 4)) + '</td>'
        + '<td>' + qF(x.QL, 1) + '</td><td>' + qF(x.Q0, 1) + '</td><td>' + qF(x.Q, 3) + '</td></tr>';
    });
    if (res.R.main.length) body += '<tr class="hit"><td colspan="9" style="text-align:right;">主变小计</td><td>' + qF(res.sMain, 3) + '</td></tr>';
    else body += '<tr><td colspan="10" style="color:#94a3b8;">未录入主变数据（不参与计算）</td></tr>';
    h.push(qTbl(head, body));
  }

  /* 五、送出线路 */
  h.push('<h2 class="blk">五、送出线路无功损耗 <span class="blk-tip">按规程只计入感性无功与充电功率的一半（×0.5）</span></h2>');
  {
    const head = ["序号", "输送功率<br>(MW)", "长度<br>(km)", "线路型号", "单位长度电感<br>(mH/km)", "单位长度电容<br>(μF/km)",
                  "感性无功（一半）<br>(Mvar)", "容性无功（一半）<br>(Mvar)"];
    let body = "";
    res.R.out.forEach(function(x, i){
      body += '<tr><td>' + (i + 1) + '</td><td>' + qCell(x.r.p) + '</td><td>' + qCell(x.r.len) + '</td>'
        + '<td class="l">' + qCell(x.r.name) + '</td>'
        + '<td>' + qCell(x.r.L) + '</td><td>' + qCell(x.r.C) + '</td>'
        + '<td>' + qF(x.QL, 3) + '</td><td>' + qF(x.QC, 3) + '</td></tr>';
    });
    if (res.R.out.length) body += '<tr class="hit"><td colspan="6" style="text-align:right;">送出线路小计（线路电压 ' + qU(res.Uo) + ' kV）</td>'
      + '<td>' + qF(res.sOutL, 3) + '</td><td>' + qF(res.sOutC, 3) + '</td></tr>';
    else body += '<tr><td colspan="8" style="color:#94a3b8;">未录入送出线路数据（不参与计算）</td></tr>';
    h.push(qTbl(head, body));
  }

  /* 六、汇总 */
  h.push('<h2 class="blk">六、无功补偿容量汇总 <span class="blk-tip">按 GB/T 19963-2011 第 7.2 条的补偿范围统计</span></h2>');
  {
    const head = ["项目", "满发感性无功<br>(Mvar)", "空载容性无功<br>(Mvar)", "备注"];
    let body = '';
    body += '<tr><td>箱变</td><td>' + qF(res.sBox, 3) + '</td><td>—</td><td>负载无功损耗 ＋ 空载无功损耗</td></tr>';
    body += '<tr><td>集电线路</td><td>' + qF(res.sCollL, 3) + '</td><td>' + qF(res.sCollC, 3) + '</td><td>感性无功 / 容性无功（按行逐根电缆计算）</td></tr>';
    body += '<tr><td>主变</td><td>' + qF(res.sMain, 3) + '</td><td>—</td><td>负载无功损耗 ＋ 空载无功损耗（满载）</td></tr>';
    body += '<tr><td>送出线路</td><td>' + qF(res.sOutL, 3) + '</td><td>' + qF(res.sOutC, 3) + '</td><td>只计入一半的感性无功与充电功率</td></tr>';
    body += '<tr class="hit"><td>合计</td><td><b>' + qF(res.totalL, 3) + '</b></td><td><b>' + qF(res.totalC, 3) + '</b></td><td>电容性补偿容量 / 电感性补偿容量</td></tr>';
    if (margin > 0){
      body += '<tr><td>建议配置容量<br>（含 ' + qI(margin) + '% 裕量）</td><td><b>' + qF(subL, 3) + '</b></td><td><b>' + qF(subC, 3) + '</b></td><td>合计 × (1 + 裕量)</td></tr>';
    }
    h.push(qTbl(head, body));
  }
  h.push('<div class="note" style="margin-top:10px;">'
    + '<b>结论：</b>本风电场满发时的感性无功功率为 <b>' + qF(res.totalL, 2) + ' Mvar</b>，'
    + '空载时的容性无功功率为 <b>' + qF(res.totalC, 2) + ' Mvar</b>。'
    + '据此，无功补偿装置的<b>容性</b>容量不宜小于 ' + qF(subL, 2) + ' Mvar，'
    + '<b>感性</b>容量不宜小于 ' + qF(subC, 2) + ' Mvar' + (margin > 0 ? '（已计入 ' + qI(margin) + '% 裕量）' : '') + '。'
    + '无功补偿装置的具体型式（SVG / FC 等）与容量范围应结合接入系统报告及其批复意见、电能质量评估结论确定。'
    + '</div>');
  h.push('<div class="note" style="margin-top:6px; color:#94a3b8;">'
    + '注：变压器负载无功损耗按满载计算；集电线路每行代表一根电缆（一回），逐行计算后累加；'
    + '送出线路按规程只计入其感性无功与充电功率的一半。数据来源为风电场电气设备参数与电缆（导线）厂家资料。'
    + '</div>');

  $("qResult").innerHTML = h.join("");
}
function qRenderDetail(){
  /* 结果区下方的行明细（仅在屏幕上展示，便于核对输入） */
  return "";
}

/* ---- 入口 ---- */
function qInit(){
  if (!$("mod_m3")) return;
  if (!Array.isArray(QKINDS) || !QKINDS.length) QKINDS = Q_KIND_DEF.map(d => d.k);
  if (!Q || typeof Q !== "object" || !Array.isArray(Q.box)) Q = qDef();
  qNormalizeColl();
  qNormalizeOut();
  qSetMarginUI();
  qRenderKinds();
}
function runQ(){
  const errEl = $("qErrMsg");
  try{
    if (errEl){ errEl.className = "msg"; errEl.textContent = ""; }
    if ($("qMargin") && typeof Q === "object") Q.margin = $("qMargin").value;
    const res = qCalc();
    QRES = res;
    qRender(res);
    $("qResult").classList.remove("hidden");
    if ($("qInitTip")) $("qInitTip").classList.add("hidden");
    if ($("qHdTip")) $("qHdTip").textContent = "满发感性 " + qF(res.totalL, 2) + " Mvar · 空载容性 " + qF(res.totalC, 2) + " Mvar";
    try{ renderProj(); }catch(e){}
    return res;
  }catch(e){
    if (errEl){ errEl.className = "msg err"; errEl.textContent = e.message || String(e); }
    return null;
  }
}
function resetQ(){
  invalidateResult("m3");
  Q = qDef();
  QKINDS = Q_KIND_DEF.map(d => d.k);
  if ($("qProjName")) $("qProjName").value = "";
  qSetMarginUI();
  const r = $("qResult"); if (r){ r.classList.add("hidden"); r.innerHTML = ""; }
  const em = $("qErrMsg"); if (em){ em.className = "msg"; em.textContent = ""; }
  if ($("qInitTip")) $("qInitTip").classList.remove("hidden");
  if ($("qHdTip")) $("qHdTip").textContent = "";
  qRenderKinds();
  try{ renderProj(); }catch(e){}
}
