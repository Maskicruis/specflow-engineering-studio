'use strict';

// Run the packaged page against a temporary server and a nonpersistent Electron session.
const { app, BrowserWindow } = require('electron');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const output = path.resolve(__dirname, '../.build/electrical-qa');
fs.mkdirSync(output, { recursive: true });
app.setPath('userData', path.join(output, 'profile'));
app.disableHardwareAcceleration();
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

app.whenReady().then(async () => {
  const { server } = require('../src/http-server').createHttpServer({ service: {} });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  const url = 'http://127.0.0.1:' + server.address().port + '/tools/electrical';
  const win = new BrowserWindow({
    width: 1440, height: 900, useContentSize: true, show: false,
    webPreferences: { sandbox: true, nodeIntegration: false, contextIsolation: true,
      partition: 'electrical-qa', backgroundThrottling: false }
  });
  const page = win.webContents;
  const errors = [];
  page.setWindowOpenHandler(() => ({ action: 'deny' }));
  page.on('will-navigate', event => event.preventDefault());
  page.on('console-message', d => { if (d.level === 'error') errors.push(d.message); });
  const run = code => page.executeJavaScript(code);
  const click = selector => run(`document.querySelector(${JSON.stringify(selector)}).click()`);
  const act = (action, parent = '') => click(`${parent} [data-click="${action}"]`);
  const tab = name => click(`#modBar [data-p0="${name}"]`);
  const input = (selector, value, type = 'input') => run(`(() => {
    const el = document.querySelector(${JSON.stringify(selector)});
    if (!el) throw Error('Missing control ' + ${JSON.stringify(selector)});
    el.value = ${JSON.stringify(value)};
    el.dispatchEvent(new Event('${type}', {bubbles:true}));
  })()`);
  async function wait(code) {
    for (let i = 0; i < 100; i++) {
      if (await run(code)) return;
      await pause(50);
    }
    throw Error('Waiting for ' + code + ' / ' + await run('[$("toast").textContent, $("cableMsg").textContent, $("hErrMsg").textContent]'));
  }
  async function capture(name) {
    page.invalidate();
    await page.capturePage();
    await pause(260);
    fs.writeFileSync(path.join(output, name + '.png'), (await page.capturePage()).toPNG());
    assert.equal(await run('document.documentElement.scrollWidth <= innerWidth'), true, name);
  }
  async function download(action, name) {
    const filename = path.join(output, name);
    const done = new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('Download timed out ' + name)), 10000);
      page.session.once('will-download', (_event, item) => {
        item.setSavePath(filename);
        item.once('done', (_e, state) => { clearTimeout(timer); resolve(state); });
      });
    });
    await act(action);
    assert.equal(await done, 'completed');
    return fs.readFileSync(filename);
  }
  async function open(id, bytes, name) {
    await run(`(() => {
      const input = $('${id}');
      const transfer = new DataTransfer();
      const data = Uint8Array.from(atob('${bytes.toString('base64')}'), c=>c.charCodeAt(0));
      transfer.items.add(new File([data], '${name}'));
      input.files = transfer.files;
      input.dispatchEvent(new Event('change', {bubbles:true}));
    })()`);
  }
  async function print(name) {
    await run('window.qaPrint = false');
    await act('printReport');
    await wait('window.qaPrint && document.querySelector("#printRoot .pg") !== null');
    const pages = await run('document.querySelectorAll("#printRoot .pg").length');
    const bytes = await page.printToPDF({ printBackground: true, preferCSSPageSize: true });
    assert.equal(bytes.subarray(0,5).toString(), '%PDF-');
    const pdf = bytes.toString('latin1');
    assert.equal(pdf.match(/\/Type\s*\/Page\b/g).length, pages);
    const [, w, h] = pdf.match(/\/MediaBox\s*\[0 0 ([\d.]+) ([\d.]+)\]/);
    assert.equal(Number(w) > Number(h), name === 'm2');
    assert.ok(bytes.length > 15000);
    fs.writeFileSync(path.join(output, name + '.pdf'), bytes);
    await run('cleanupPagedReport()');
    console.log(name, pages, 'report pages', bytes.length, 'bytes');
  }
  try {
    await win.loadURL(url);
    await run('window.alert = msg=>{window.qaNotice=msg}; window.confirm = ()=>true; window.print=()=>{window.qaPrint=true};true');
    assert.equal(await run('typeof window.specflowDesktop'), 'undefined');
    assert.equal(await run('WEATHER.length'), 371);
    assert.equal(await run('LIBS.m1.length'), 12);
    await capture('electrical');
    await act('openKC');
    await click('#kcTab2');
    assert.match(await run('$("kcBody").textContent'), /50217/);
    await act('closeKC');
    await act('openWx');
    await input('#wxProv', '北京市', 'change');
    await act('applyWx');
    assert.equal(await run('$("tAir").value'), '29.7');
    await act('closeWx');
    await act('resetInputs');
    await act('run', '.setup');
    assert.ok(await run('$("errMsg").textContent.length > 0'));
    await input('#projName', '风电场选型示例');
    await input('#power', '4000');
    for (const key of ['air', 'soil', 'duct']) await click(`#quickConds [data-p0="${key}"]`);
    assert.equal(await run('document.querySelectorAll("#condBox :checked[type=checkbox]").length'), 3);
    await act('run', '.setup');
    assert.match(await run('$("recModel").textContent'), /7根.*300/);
    assert.match(await run('$("hdTip").textContent'), /2025.8 A/);
    await capture('cable-result');
    await print('m1');
    await input('#power', '1000');
    assert.equal(await run('$("result").classList.contains("hidden")'), true);
    await act('printReport');
    assert.match(await run('$("toast").textContent'), /请先/);

    await tab('m2');
    await input('#hProjName', '线路示例');
    await input('#hIk', '5');
    for (const [key, value] of Object.entries({ from: '1', to: '2', cap: '12', len: '1200' })) {
      await input(`[data-input="setHRow"][data-p1="${key}"]`, value);
    }
    await act('runH');
    assert.match(await run('$("hErrMsg").textContent'), /电缆库/);
    const groups = await download('exportHGroups', 'lines.xlsx');
    await act('addHGroup');
    await open('hGrpFile', groups, 'lines.xlsx');
    await wait('!!$("hImpReplace")');
    await click('#hImpReplace');
    assert.equal(await run('HGROUPS.length'), 1);
    assert.equal(await run('String(HGROUPS[0].rows[0].len)'), '1200');

    await act('openCable', '#mod_m2');
    await act('addCable');
    for (const [key, value] of Object.entries({ air:'500', soil:'410', r:'0.1', l:'0.382', c:'0.2', th:'143' })) {
      await input(`#cableTable [data-f="${key}"]`, value);
    }
    const cables = await download('exportCable', 'library.xlsx');
    await act('clearCableTab');
    assert.equal(await run('LIB_EDIT.length'), 0);
    await open('cableFile', cables, 'library.xlsx');
    await wait('LIB_EDIT.length === 1');
    await act('saveCable');
    await act('closeCable');
    await act('runH');
    assert.equal(await run('HRES?.groups[0].rows[0].rec.cnt'), 1);
    assert.ok(await run('Math.abs(HRES.groups[0].rows[0].I - 197.94866372215742) < 1e-9'));
    await print('m2');
    const project = await download('saveProject', 'example.hnlt');
    assert.match(project.toString(), /"soil":"?410/);
    assert.doesNotMatch(project.toString(), /<script/i);
    await act('resetH');
    await open('projectFile', project, 'example.hnlt');
    await wait('$("hProjName").value === "线路示例"');
    assert.equal(await run('HRES === null && LIBS.m2.length === 1'), true);
    await act('runH');

    await tab('m3');
    await act('qCopyFromM2');
    assert.deepEqual(await run('[Q.coll[0].len, Q.coll[0].name === LIBS.m2[0].name]'), ['1.2',true]);
    await act('runQ');
    assert.match(await run('$("qErrMsg").textContent'), /电压/);
    await input('[data-input="qSetU"][data-p0="coll"]', '36.75');
    await input('[data-input="qSetU"][data-p0="out"]', '115');
    const transformers = {
      box: { s: '5000', sn:'5500', uk:'6', i0:'0.4', n:'5', u:'35' },
      main: { sn:'50', uk:'10', i0:'0.5', n:'1', u:'110' },
      out: { p:'22', len:'25', L:'1', C:'0.01', name:'示例送出线' }
    };
    for (const [group, values] of Object.entries(transformers)) {
      for (const [k, v] of Object.entries(values)) {
        await input(`[data-input="qSetRow"][data-p0="${group}"][data-p2="${k}"]`, v);
      }
    }
    await input('#qMargin', '5');
    await act('runQ');
    assert.equal(await run('Q.margin'), '5');
    assert.match(await run('$("qHdTip").textContent'), /6\.882709 Mvar.*0\.621175 Mvar/);
    await print('m3');
    assert.equal(await run(`(() => {
      const cfg = collectProject();
      cfg.projName = '工程 } " <测试>';
      const legacy = '<script>window.__LOAD_CFG__ = ' + JSON.stringify(cfg) + ';window.unexpected=true;</script>';
      return applyProjectText(legacy, 'legacy.html') && !window.unexpected && $('projName').value===cfg.projName;
    })()`), true);
    assert.equal(await run(`(() => {
      const cfg = collectProject();
      cfg.libs.m2[0].id = 'invalid id';
      return validProject(cfg);
    })()`), false);
    await open('projectFile', Buffer.from('window.__LOAD_CFG__ = {"app":"电气计算助手"};'), 'invalid.hnlt');
    await wait('$("toast").textContent.includes("格式不兼容")');
    assert.equal(await run('$("hProjName").value'), '线路示例');
    await tab('m2');
    await act('runH');
    await input('[data-input="setHRow"][data-p1="len"]', '2500');
    assert.equal(await run('HRES === null'), true);
    win.setContentSize(980, 650);
    await capture('narrow');
    await tab('m1');
    await capture('narrow-cable');
    assert.deepEqual(errors, []);
    console.log('Electrical workspace passed', output);
  } finally {
    server.close();
    win.destroy();
  }
}).then(() => app.exit(0)).catch(error => { console.error(error); app.exit(1); });
