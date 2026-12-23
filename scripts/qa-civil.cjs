'use strict';

// Exercise the actual tool pages without changing any installed SpecFlow data.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const output = path.resolve(__dirname,'../.build/civil-qa');
const data = path.join(output,'profile');
fs.mkdirSync(data,{recursive:true});
app.setPath('userData',data);
app.disableHardwareAcceleration();
process.env.KB_DATA_DIR = path.join(output,'db');

app.whenReady().then(async () => {
  const { server } = require('../src/http-server').createHttpServer();
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  const win = new BrowserWindow({width:1280,height:820,useContentSize:true,show:false,
    webPreferences:{contextIsolation:true,nodeIntegration:false,backgroundThrottling:false,partition:'civil-qa'}});
  const page=win.webContents;
  const run = code => page.executeJavaScript(code);
  const pause = ms=>new Promise(r=>setTimeout(r,ms));
  const errors=[];
  page.on('console-message',details=>{
    if (details.level==='error' && !details.message.includes('favicon.ico')) errors.push(details.message);
  });
  async function capture(name) {
    await run('new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r(true))))');
    page.invalidate();
    await page.capturePage();
    await pause(260);
    const img=await page.capturePage();
    fs.writeFileSync(path.join(output,name+'.png'),img.toPNG());
    assert.equal(await run('document.body.scrollWidth<=innerWidth'),true,'page overflows '+name);
  }
  async function wait(code) {
    for(let i=0;i<160;i++) {
      if(await run(code)) return;
      await pause(70);
    }
    throw new Error(code+' failed. '+await run('document.body.innerText.slice(-450)'));
  }
  const ready=()=>wait('!!document.querySelector(".status.ok")');
  const click=selector=>run(`document.querySelector('${selector}').click()`);
  const action=id=>click(`[data-act="${id}"]`);
  async function download(id, name) {
    const target=path.join(output,name);
    const completed = new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(new Error('Download timed out: '+name)),12000);
      page.session.once('will-download',(_event,item)=>{
        item.setSavePath(target);
        item.once('done',(_evt,state)=>{clearTimeout(timer);resolve(state);});
      });
    });
    await action(id);
    assert.equal(await completed,'completed');
    const content=fs.readFileSync(target,'utf8');
    if(id==='export') assert.ok(content.startsWith('\uFEFF'));
    return content;
  }
  async function reopen(json) {
    await run(`(()=>{const f=document.querySelector('#file');const dt=new DataTransfer();dt.items.add(new File([${JSON.stringify(json)}],"test.json"));f.files=dt.files;f.dispatchEvent(new Event('change'))})()`);
  }
  const change=(key,val)=>run(`(()=>{const el=document.querySelector('[data-path="${key}"]'); if(el.type==='checkbox') el.checked=${JSON.stringify(val)};else el.value=${JSON.stringify(val)};el.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  try {
    await win.loadURL(base);
    await run("showPage('tools')");
    await wait('document.querySelectorAll("[data-tool-card]").length===6');
    assert.equal(await run('document.title'), '新能源设计助手');
    await wait('document.querySelectorAll("img.tool-icon").length===6 && Array.from(document.querySelectorAll("img.tool-icon")).every(icon=>icon.complete && icon.naturalWidth===256)');
    assert.equal(await run('new Set(Array.from(document.querySelectorAll("img.tool-icon"), img=>img.src)).size'),6);
    await capture('catalog');
    await run("document.documentElement.dataset.theme='light'");
    await capture('catalog-light');
    await click('[data-tool-filter="electrical"]');
    assert.equal(await run('document.querySelectorAll("[data-tool-card]:not([hidden])").length'),1);
    assert.equal(await run('document.querySelector("[data-tool-card]:not([hidden]) [data-tool-launch]").dataset.toolLaunch'),'electrical');
    await click('[data-tool-filter="structure"]');
    assert.equal(await run('document.querySelectorAll("[data-tool-card]:not([hidden])").length'),1);
    await run("window.open=url=>{window.lastTestTool=url;return {}};true");
    for (const [letter,id] of [['f','foundation-quantities'],['e','site-indicators'],['d','electrical']]) {
      await run(`document.dispatchEvent(new KeyboardEvent('keydown',{key:'${letter}',ctrlKey:true,altKey:true,bubbles:true}))`);
      assert.equal(await run('window.lastTestTool'),'/tools/'+id);
    }
    await run("localStorage.setItem('kb-theme','light')");
    await win.loadURL(base+'/tools/site-indicators');
    await ready();
    const metric=k=>run(`document.querySelector('[data-metric="${k}"]').innerText`);
    assert.match(await metric('far'),/0\.0312/);
    assert.match(await metric('density'),/3\.12/);
    assert.match(await metric('coefficient'),/0\.08/);
    await capture('totals');
    const totalsJson=await download('save','totals.json');
    assert.equal(JSON.parse(totalsJson).gross,1202.93);
    assert.match(await download('export','totals.csv'),/地上构筑物面积 ÷ 红线面积 × 100%,0\.08/);
    await change('unitCost','2500'); await ready();
    assert.match(await metric('estimated'),/300\.73/);
    assert.match(await metric('landCost'),/102\.52/);
    await action('tab/1'); await capture('totals-details');
    await action('tab/0'); await change('gross','0');
    await wait('!!document.querySelector(".status.bad")');
    assert.ok(await run('document.querySelector("[data-act=export]").disabled'));
    await action('undo'); await ready();
    await action('mode/v1'); await ready();
    assert.match(await metric('coefficient'),/3\.00/);
    await capture('site');
    const siteJson=await download('save','site.json');
    assert.equal(JSON.parse(siteJson).buildings[0].count,2);
    assert.match(await download('export','site.csv'),/容积率,,1.13/);
    assert.match(await run('document.querySelector("#summary").innerText'),/1\.130/);
    await change('site','15000');
    await wait('!!document.querySelector(".status.bad")');
    assert.ok(await run('document.querySelector("[data-act=export]").disabled'));
    await action('undo'); await ready();
    await action('tab/1'); await capture('buildings');
    await action('paste');
    await run(`document.querySelector('#paste-input').value="仓库\\t2\\t2000\\t4000\\t0\\t0"`);
    await action('replace'); await ready();
    assert.match(await run('document.querySelector(".metrics").innerText'),/0\.000/);
    await action('tab/3'); await capture('site-details');
    await reopen(siteJson);
    await wait('document.querySelector(".metrics")?.innerText.includes("1.130")');
    await action('mode/v2'); await ready();
    assert.match(await metric('estimated'),/300\.73/);
    await action('new'); await wait('!!document.querySelector(".status.bad")');
    await change('site','10000'); await change('gross','5000'); await ready();
    assert.match(await metric('far'),/0\.5000/);
    assert.match(await metric('coefficient'),/—/);
    await reopen(totalsJson); await wait('document.querySelector(".metrics")?.innerText.includes("0.0312")');
    await new Promise(resolve=>{ page.once('did-finish-load',resolve); win.reload(); });
    await ready();
    assert.match(await metric('far'),/0\.0312/);
    await reopen(siteJson); await wait('document.querySelector(".metrics")?.innerText.includes("1.130")');
    await action('mode/v2'); await ready();
    win.setContentSize(885,655); await capture('totals-small');
    win.setContentSize(1280,820);
    await run("localStorage.setItem('kb-theme','dark')");
    await win.loadURL(base+'/tools/foundation-quantities');
    await ready();
    await capture('foundation');
    await change('count','2'); await ready();
    assert.match(await run('document.querySelector("#summary").innerText'),/13\.176/);
    await action('directory');
    assert.equal(await run('document.querySelectorAll(".type-directory button").length'),10);
    await capture('directory');
    await action('type/cup');
    await wait('!!document.querySelector(".status.reserved")');
    assert.equal(await run('document.querySelector(".amounts")===null'),true);
    assert.ok(await run('["export","copy","save"].every(id=>document.querySelector("[data-act="+id+"]").disabled)'));
    await action('drawing'); await capture('drawing'); await action('close');
    await action('return'); await ready();
    assert.match(await run('document.querySelector("#summary").innerText'),/13\.176/);
    await change('foundation_type','pile');
    await wait('!!document.querySelector(".status.reserved")');
    assert.equal(await run('document.querySelector(".amounts")===null'),true);
    await capture('reserved');
    await action('return'); await ready();
    await action('tab/1');
    await change('column.enabled',true); await ready();
    await change('column.rebar_enabled',true);
    await change('column.height_m','2.65'); await ready();
    assert.match(await run('document.querySelector("#summary").innerText'),/15\.084/);
    await capture('column');
    const project=await download('save','footing.json');
    assert.equal(JSON.parse(project).column.height_m,2.65);
    assert.match(await download('export','footing.csv'),/C30 混凝土合计.*7.542,15.084/);
    await action('axis/plan'); await action('tab/2');
    await action('clone/0'); await ready(); await action('undo'); await ready();
    await capture('steel');
    await action('tab/4'); await action('capture'); await ready();
    await wait('document.querySelector("#compare").innerText.includes("0.00%")');
    await action('tab/0'); await change('excavation_depth_m','0.1');
    await wait('!!document.querySelector(".status.bad")');
    await action('locate');
    assert.equal(await run('document.activeElement.dataset.path'),'excavation_depth_m');
    await action('undo'); await ready();
    await reopen('{"bad":true}');
    await wait('document.querySelector("#notice").innerText.includes("保留当前工程")');
    await action('tab/3');
    await capture('foundation-details');
    win.setContentSize(885,655);
    await action('tab/0');
    await capture('narrow');
    assert.deepEqual(errors,[]);
    console.log('SpecFlow catalog, layout, keyboard, import, quantities, undo and validation passed.');
  } finally {
    win.destroy(); server.close();
  }
}).then(()=>app.quit(),err=>{console.error(err);app.exit(1);});
