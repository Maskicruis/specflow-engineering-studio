'use strict';

// 静态控件和动态表格共用显式的操作列表，导入值只作为数据处理。
function chooseSheet(id){ $(id).click(); }
function setMargin(value){ Q.margin = value; }
function viewConditions(){ $("condBox").scrollIntoView({block:"start"}); }

function refreshSetup(){
  const power = Number($("power").value);
  $("loadSummary").textContent = power > 0 ? power + " " + $("punit").value : "待填写";
  $("cableSummary").textContent = LIBS.m1.filter(e => e.use !== false).length + " 种规格";
  for (const el of $("quickConds").children){
    el.setAttribute("aria-pressed", String($("chk_" + el.dataset.p0).checked));
  }
}

const electricalActions = {
  addCable, addHGroup, addHRow, applyFlt, applyWx, chooseSheet, clearCableTab, clearFlt,
  closeCable, closeKC, closeWx, delCable, delHGroup, delHRow, exportCable, exportHGroups,
  fillWxCity, kcSetTab, onAddTypeChange, onHVoltChange, onlyVisible, openCable, openKC,
  openProject, openWx, printReport, qAddKind, qAddRow, qCopyFromM2, qDelKind, qDelRow,
  qSetCustom, qSetRow, qSetU, renderWx, resetH, resetInputs, resetQ, restoreMin, restorePreset,
  run, runH, runQ, saveCable, saveProject, setAllVisible, setHGName, setHRow, setMargin,
  switchModule, toggleCond, toggleMin, viewConditions
};

function actionArgs(el){
  const values = [];
  for (let i = 0; el.hasAttribute("data-p"+i); i++){
    const token = el.getAttribute("data-p"+i);
    switch(token){
      case "@value": values.push(el.value); break;
      case "@checked": values.push(el.checked); break;
      case "@true": values.push(true); break;
      case "@false": values.push(false); break;
      default: values.push(token);
    }
  }
  return values;
}

const resultIds = {
  m1:["result", "initTip", "hdTip", "errMsg"],
  m2:["hResult", "hInitTip", "hHdTip", "hErrMsg"],
  m3:["qResult", "qInitTip", "qHdTip", "qErrMsg"]
};
function invalidateResult(key){
  const [result, hint, summary, error] = resultIds[key];
  $(result).classList.add("hidden");
  $(hint).classList.remove("hidden");
  $(summary).textContent = "";
  $(error).textContent = "";
  $(error).className = "msg";
  if (key === "m1") refreshSetup();
  if (key === "m2"){
    HRES = null;
    $("emptyHV").hidden = LIBS.m2.length > 0;
  }
  if (key === "m3") QRES = null;
}

// 编辑参数后隐藏旧报告，避免打印过期数据或把旧的高压电缆型号复制到无功补偿表。
const changeRows = new Set(["toggleCond", "addHGroup", "delHGroup", "addHRow", "delHRow",
  "qAddKind", "qDelKind", "qAddRow", "qDelRow", "qCopyFromM2", "qSetCustom"]);
const runActions = new Set(["run", "runH", "runQ"]);
for (const type of ["click","input","change"]){
  document.addEventListener(type, event => {
    const el = event.target.closest("[data-"+type+"]");
    const action = el?.dataset[type];
    if (type !== "click" && event.target.closest(".wrap .left") && event.target.type !== "file"){
      invalidateResult(curMod);
    }
    if (!Object.hasOwn(electricalActions, action)) return;
    if (runActions.has(action)) invalidateResult(curMod);
    electricalActions[action](...actionArgs(el));
    if (changeRows.has(action)) invalidateResult(curMod);
    if (action === "switchModule"){
      window.scrollTo(0,0);
    }
    if (runActions.has(action)){
      const panel = $("mod_" + curMod).querySelector(".right");
      if (panel.getBoundingClientRect().top < 0 || panel.getBoundingClientRect().top > innerHeight - 140){
        panel.scrollIntoView({block:"start"});
      }
    }
  });
}

init();
$("quickConds").replaceChildren(...CONDS.map(c => {
  const btn = document.createElement("button");
  btn.dataset.click = "toggleCond";
  btn.dataset.p0 = c.k;
  btn.textContent = c.name;
  return btn;
}));
refreshSetup();
$("emptyHV").hidden = LIBS.m2.length > 0;
document.querySelector('[data-click="applyWx"]').hidden = curMod === "m3";
