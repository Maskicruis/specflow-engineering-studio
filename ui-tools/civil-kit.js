'use strict';

try { document.documentElement.dataset.theme = localStorage.getItem('kb-theme') || 'dark'; } catch {}

window.Civil = (() => {
  const $ = selector => document.querySelector(selector);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const fmt = (v, digits = 2) => v == null ? '—' : v !== 0 && (Math.abs(v) < .5 * 10**-digits || Math.abs(v) >= 1e9)
    ? Number(v.toPrecision(5)).toString() : v.toLocaleString('zh-CN', {minimumFractionDigits:digits,maximumFractionDigits:digits});
  function safeCell(value) {
    if (typeof value === 'number') return String(value);
    const text = String(value ?? '').replace(/[\r\n\t]/g,' ');
    return /^[\s\uFEFF]*[=+@-]/.test(text) ? "'" + text : text;
  }
  const csv = rows => rows.map(row => row.map(value => {
    const text = safeCell(value);
    return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"','""') + '"' : text;
  }).join(',')).join('\r\n');
  function download(name, content, ext) {
    const url = URL.createObjectURL(new Blob([ext === 'csv' ? '\uFEFF' : '', content], {
      type: ext === 'csv' ? 'text/csv;charset=utf-8' : 'application/json'
    }));
    const a = document.createElement('a');
    a.href = url;
    a.download = name.slice(0,100).replace(/[\\/:*?"<>|\x00-\x1F]/g, '_') + '.' + ext;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
  function get(data, path) {
    return path.split('.').reduce((v,key) => v?.[key],data);
  }
  function set(data, path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const target = keys.reduce((v,key) => v[key],data);
    target[last] = value;
  }
  const btn = (action, text, style = '') => `<button type="button" class="${style}" data-act="${action}">${esc(text)}</button>`;
  const title = (text, detail = '', extra = '') => `<div class="heading"><h2>${esc(text)}</h2><small>${esc(detail)}</small>${extra}</div>`;
  const hint = text => `<p class="hint">${esc(text)}</p>`;
  const table = (head, rows) => `<div class="tablewrap"><table><thead><tr>${head.map(h=>`<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(line=>`<tr>${line.map(cell=>`<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  function field(data, path, label, unit = '', options = {}) {
    const value = get(data,path);
    const common = `data-path="${esc(path)}" aria-label="${esc(options.aria || label)}" ${options.disabled ? 'disabled' : ''}`;
    if (options.check) return `<label class="check"><input type="checkbox" ${common} ${value ? 'checked' : ''}>${esc(label)}</label>`;
    const inner = options.choices
      ? `<select ${common}>${options.choices.map(([key, name])=>
          `<option value="${esc(key)}" ${String(key) === String(value) ? 'selected' : ''}>${esc(name)}</option>`).join('')}</select>`
      : `<input ${common} type="text" autocomplete="off" ${options.text ? 'maxlength="150"' : 'inputmode="decimal"'}
           value="${esc(value)}" placeholder="${esc(options.placeholder)}">`;
    return `<label class="field">${options.flat ? '' : '<span>'+esc(label)+'</span>'}<span class="control">${inner}${unit ? '<i>'+esc(unit)+'</i>' : ''}</span></label>`;
  }
  function start(config) {
    const root = $('#workspace');
    root.innerHTML = `<header><div class="brand"><img src="/tool-icons/${esc(config.id)}.png" alt=""><div>
        <small>新能源设计助手　/　${esc(config.discipline)}</small><h1>${esc(config.title)}</h1></div></div>
      <nav>${btn('new','新建')+btn('sample','示例')+btn('open','打开')+btn('save','保存工程','secondary')+btn('export','导出 CSV','primary')}</nav>
      <input type="file" id="file" accept=".json,application/json" hidden></header>
      <section class="toolbar"><span class="doc"></span><span id="autosave"></span>
        ${btn('undo','↶ 撤销','plain')+btn('redo','↷ 重做','plain')}${config.tools || ''}<span class="status" aria-live="polite"></span></section>
      <div class="workspace"><section class="editor"><nav class="tabs"></nav>
        <div id="form"></div></section><aside><div class="side-head">${title(config.summary,'',btn('copy','复制表格','secondary'))}</div>
        <div id="summary"></div></aside></div>
      <footer><span role="status" id="notice"></span>${btn('locate','定位问题','secondary')}${btn('help','计量说明','plain')}</footer>
      <dialog id="dialog"><div class="dialog-head"><h2></h2>${btn('close','关闭')}</div><div id="modal"></div></dialog>`;
    const key = 'specflow.civil.' + config.id;
    const modeOf = p => config.modeOf?.(p) || 'v1';
    const drafts = new Map();
    function resume(mode) {
      if (drafts.has(mode)) return structuredClone(drafts.get(mode));
      try {
        const cached = JSON.parse(localStorage.getItem(key+'.'+mode));
        if (cached?.project && modeOf(cached.project) === mode)
          return config.restore(cached.project, cached.followTop);
      } catch {}
      return null;
    }
    const history = [], redo = [];
    let lastField, lastTime = 0, revision = 0, timer, invalid, activeTab = 0;
    let draft = config.example(), result = null, restoring = false;
    try {
      const mode = config.modeOf && localStorage.getItem(key+'.mode') || modeOf(draft);
      const cached = resume(mode);
      if (cached) { draft = cached; restoring = true; }
    } catch {}
    function notice(message, error = false) {
      $('#notice').textContent = message;
      $('#notice').className = error ? 'bad' : '';
    }
    function refreshHistory() {
      $('[data-act="undo"]').disabled = !history.length;
      $('[data-act="redo"]').disabled = !redo.length;
    }
    function checkpoint(path) {
      const now = Date.now();
      if (!path || path !== lastField || now-lastTime > 1000) {
        history.push(structuredClone(draft));
        if (history.length > 50) history.shift();
      }
      lastField = path;
      lastTime = now;
      redo.length = 0;
      refreshHistory();
    }
    function change(fn, tab = activeTab) {
      const next = structuredClone(draft);
      fn(next);
      checkpoint();
      draft = next;
      activeTab = tab;
      drawForm();
      queue();
    }
    function highlight() {
      document.querySelectorAll('[aria-invalid]').forEach(el=>el.removeAttribute('aria-invalid'));
      const input = [...document.querySelectorAll('[data-path]')].find(el=>el.dataset.path === invalid?.field);
      if (input) input.setAttribute('aria-invalid','true');
      $('[data-act="locate"]').hidden = !invalid?.field;
      return input;
    }
    function drawForm(reset = false) {
      const form = $('#form'), scroll = reset ? 0 : form.scrollTop;
      const tabs = config.tabsFor?.(draft) || config.tabs;
      if (activeTab >= tabs.length) activeTab = 0;
      $('.tabs').innerHTML = tabs.map((t,i)=>btn('tab/'+i,t,'tab')).join('');
      root.querySelectorAll('[data-act^="mode/"]').forEach(el=>
        el.setAttribute('aria-pressed',String(el.dataset.act === 'mode/'+modeOf(draft))));
      if (config.restricted?.(draft)) activeTab = 0;
      root.querySelectorAll('.tab').forEach((tab,i) => {
        tab.setAttribute('aria-pressed',String(i === activeTab));
        tab.disabled = !!i && !!config.restricted?.(draft);
      });
      form.innerHTML = config.form(draft,activeTab);
      form.querySelectorAll('input[data-path^="benchmarks."]').forEach(el=>showBenchmark(el,false));
      config.decorate?.(draft,result,activeTab);
      highlight();
      form.scrollTop = scroll;
    }
    function render(message) {
      $('.doc').textContent = draft.name || '未命名工程';
      if (config.restricted?.(draft)) {
        $('.status').textContent = '预留类型';
        $('.status').className = 'status reserved';
        for (const id of ['copy','save','export']) $('[data-act="'+id+'"]').disabled = true;
        $('#summary').innerHTML = '<div class="empty">尚无适用的计算公式。切回扩展基础可继续算量。</div>';
        $('#autosave').textContent = '扩展基础草稿已保留';
        $('[data-act="locate"]').hidden = true;
        notice('预留类型仅供查看，已暂停计算、保存及导出。');
        return;
      }
      $('.status').textContent = invalid ? '请检查输入' : result ? '已计算' : '计算中…';
      $('.status').className = 'status ' + (invalid ? 'bad' : result ? 'ok' : '');
      for (const id of ['copy','save','export']) $('[data-act="'+id+'"]').disabled = !result;
      $('#summary').innerHTML = result ? config.summaryHtml(result)
         : `<div class="empty">${esc(invalid?.message || '正在计算…')}</div>`;
      config.decorate?.(draft,result,activeTab);
      highlight();
      notice(invalid?.message || message || (result ? config.advice(result) : '正在核对参数…'), !!invalid);
    }
    function success(answer) {
      invalid = null;
      result = answer;
      try {
        const mode = modeOf(answer.project);
        localStorage.setItem(key+'.'+mode, JSON.stringify({project:answer.project, followTop:draft.followTop}));
        if (config.modeOf) localStorage.setItem(key+'.mode',mode);
        $('#autosave').textContent = '本机草稿已更新';
      } catch { $('#autosave').textContent = '请手动保存'; }
      render();
    }
    function queue(delay = 0) {
      if (config.modeOf) drafts.set(modeOf(draft),draft);
      clearTimeout(timer);
      const current = ++revision;
      invalid = null;
      result = null;
      $('#autosave').textContent = '尚未写入草稿';
      render();
      if (config.restricted?.(draft)) return;
      timer = setTimeout(async () => {
        try {
          const next = await config.calculate(structuredClone(draft));
          if (current === revision) success(next);
        } catch (err) {
          if (current !== revision) return;
          invalid = err;
          render();
        }
      },delay);
    }
    async function open(file) {
      if (!file) return;
      if (file.size > 2*1024*1024) throw new Error('工程文件不能超过 2 MB。');
      const current = revision;
      const data = JSON.parse((await file.text()).replace(/^\uFEFF/,''));
      const answer = await config.load(data);
      if (current !== revision) throw new Error('正在编辑工程，已取消打开。');
      change(next => {
        for (const k of Object.keys(next)) delete next[k];
        Object.assign(next,config.restore(answer.project));
      },0);
    }
    async function act(action) {
      const [op,arg] = action.split('/');
      if (op === 'mode' && config.modeOf && config.modes.includes(arg)) {
        if (modeOf(draft) === arg) return;
        const next = resume(arg) || config.example(arg);
        checkpoint(); draft = next; activeTab = 0;
        drawForm(true); queue(); return;
      }
      if (op === 'tab') { activeTab = +arg; drawForm(true); return; }
      if (op === 'open') { $('#file').click(); return; }
      if (op === 'new' || op === 'sample') {
        checkpoint(); draft = op === 'new' ? config.empty(modeOf(draft)) : config.example(modeOf(draft));
        activeTab = 0; drawForm(true); queue(); return;
      }
      if (op === 'undo' || op === 'redo') {
        const [from,to] = op === 'undo' ? [history,redo] : [redo,history];
        if (!from.length) return;
        lastField = null;
        const previousMode = modeOf(draft);
        to.push(draft); draft = from.pop();
        if (modeOf(draft) !== previousMode) activeTab = 0;
        refreshHistory(); drawForm(); queue(); return;
      }
      if (op === 'locate') {
        activeTab = config.tabFor(invalid?.field || '', draft);
        drawForm(); const input = highlight();
        input?.focus(); input?.select?.(); return;
      }
      if (op === 'close') { $('#dialog').close(); return; }
      if (op === 'help') { modal('计量说明',config.help); return; }
      if (['save','export','copy'].includes(op)) {
        if (!result) { notice(invalid?.message || '请等待计算完成。',true); return; }
        const snapshot = result, rev = revision, name = snapshot.project.name + '-' + config.title;
        if (op === 'save') download(name, JSON.stringify(snapshot.project,null,2),'json');
        if (op === 'export') {
          const report = await config.report(snapshot);
          if (rev !== revision) throw new Error('计算条件已修改，请重新导出。');
          download(name,report,'csv');
        }
        if (op === 'copy') {
          await navigator.clipboard.writeText(config.copy(snapshot).map(row => row.map(safeCell).join('\t')).join('\n'));
          notice('已复制，可粘贴至 Excel。'); return;
        }
        notice(op === 'save' ? '已生成工程 JSON，可再次打开复算。' : '已生成 UTF-8 CSV 报表。');
        return;
      }
      config.act?.({op,arg,draft,result,change,modal,notice,render});
    }
    function modal(name, html) {
      $('.dialog-head h2').textContent = name;
      $('#modal').innerHTML = html;
      $('#dialog').showModal();
    }
    const failed = e => notice(e.message || String(e),true);
    root.addEventListener('click',event => {
      const button = event.target.closest('button[data-act]');
      if (button) act(button.dataset.act).catch(failed);
    });
    $('#file').addEventListener('change',event => {
      const input = event.target;
      open(input.files[0]).catch(err=>failed(new Error('打开失败，保留当前工程。' + err.message)));
      input.value = '';
    });
    $('#form').addEventListener('input',event => {
      const el = event.target, path = el.dataset.path;
      if (!path) return;
      const switcher = el.tagName === 'SELECT' || el.type === 'checkbox';
      checkpoint(switcher ? null : path);
      set(draft,path,el.type === 'checkbox' ? el.checked : el.value);
      if (config.edited?.(draft,path)) drawForm();
      queue(switcher ? 0 : config.delay || 0);
    });
    function showBenchmark(el,full) {
      const path=el.dataset.path;
      if (!path?.startsWith('benchmarks.')) return;
      const raw=get(draft,path);
      if (raw != null && String(raw).length > 12 && Number.isFinite(+raw)) {
        el.value=full ? String(raw) : String(Number(Number(raw).toPrecision(11)));
      }
    }
    $('#form').addEventListener('focusin',event=>showBenchmark(event.target,true));
    $('#form').addEventListener('focusout',event=>{lastField = null;showBenchmark(event.target,false);});
    document.addEventListener('keydown', event => {
      if (event.isComposing || event.altKey || $('#dialog').open || !(event.ctrlKey || event.metaKey)) return;
      const op = {s:'save',e:'export',o:'open',z:event.shiftKey?'redo':'undo',y:'redo',enter:'locate'}[event.key.toLowerCase()];
      if (op) { event.preventDefault(); act(op).catch(failed); }
    });
    try { drawForm(); } catch (err) {
      if (!restoring) throw err;
      draft = config.example(); drawForm();
    }
    refreshHistory();
    queue();
  }
  return { start,esc,fmt,btn,field,table,get,title,hint,csv };
})();
