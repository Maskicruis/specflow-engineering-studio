'use strict';

// Source artwork for the catalogue, web tabs and native tool windows.
// Run npm run icons:tools after a change. Rendering uses the project's copy of Chromium.
const {app, BrowserWindow} = require('electron');
const fs = require('node:fs');
const path = require('node:path');

const artwork = {
  calculator: {
    colors: ['#526d94', '#223b63'],
    shape: `<rect x="14" y="9" width="36" height="46" rx="6" fill="#f2f7ff"/>
      <rect x="18" y="13" width="28" height="11" rx="2.5" fill="#264265"/>
      <path d="M33 19h8" stroke="#72f3de" stroke-width="3" stroke-linecap="round"/>
      <path d="M21 31h2m8 0h2m-12 8h2m8 0h2m-12 8h2m8 0h2" stroke="#375579" stroke-width="5" stroke-linecap="round"/>
      <rect x="39" y="28.5" width="7" height="5" rx="2" fill="#ff9954"/>
      <rect x="39" y="36.5" width="7" height="13" rx="2" fill="#00a892"/>`
  },
  'foundation-quantities': {
    colors: ['#608df9', '#2446b1'],
    shape: `<path d="m8 39 24-11 24 11-24 11z" fill="#ebf7ff"/>
      <path d="m8 39 24 11v7L8 46z" fill="#afdcff"/>
      <path d="M56 39 32 50v7l24-11z" fill="#65b5ff"/>
      <path d="m16 32 16-7 16 7-16 7z" fill="#fff"/>
      <path d="m16 32 16 7v7l-16-7z" fill="#b7e1ff"/>
      <path d="m48 32-16 7v7l16-7z" fill="#5599ef"/>
      <path d="m24 11 8-4 8 4v20l-8 4-8-4z" fill="#fff"/>
      <path d="m24 11 8 4v20l-8-4z" fill="#d3edff"/>
      <path d="m40 11-8 4v20l8-4z" fill="#80c0fe"/>`
  },
  'site-indicators': {
    colors: ['#14bb9a', '#006964'],
    shape: `<rect x="12" y="37" width="10" height="14" rx="2" fill="#81ead0"/>
      <rect x="27" y="31" width="10" height="20" rx="2" fill="#c9fff1"/>
      <rect x="42" y="24" width="10" height="27" rx="2" fill="#fff"/>
      <path d="m12 28 13-10 9 4 15-11m-10 0h10v9" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>`
  },
  electrical: {
    colors: ['#7852df', '#36228e'],
    shape: `<defs><linearGradient id="bolt" x2=".25" y2="1">
        <stop stop-color="#fffad0"/><stop offset=".55" stop-color="#ffdf4a"/><stop offset="1" stop-color="#ffac19"/>
      </linearGradient></defs>
      <path d="M35 8h10L34 27h15L21 57l8-22H15z" transform="translate(0 2)" fill="#30175f" opacity=".45"/>
      <path d="M33 8h12L34 27h15L21 56l8-21H15z" stroke="#ffda51" stroke-width="2" stroke-linejoin="round" fill="url(#bolt)"/>
      <path d="M33 8h12L15 35z" fill="white" opacity=".38"/>`
  },
  'site-parameters': {
    colors: ['#27b5a2', '#124d7c'],
    shape: `<path d="M32 10c-8.2 0-14.5 6.4-14.5 14.6 0 9.4 11.1 18.6 13.6 20.6.6.5 1.4.5 1.9 0 2.5-2 13.5-11.2 13.5-20.6C46.5 16.4 40.2 10 32 10Z" fill="#f4fcff"/>
      <path d="M32 17c-4.4 0-7.8 3.4-7.8 7.6 0 4.9 5.7 10.2 7.8 11.9 2.1-1.7 7.8-7 7.8-11.9 0-4.2-3.4-7.6-7.8-7.6Z" fill="#1c79a1"/>
      <circle cx="32" cy="24.9" r="2.7" fill="#9cebdc"/>
      <path d="M11 53c5-4.2 9 4.2 14 0s9 4.2 14 0 8 3.5 14 0" fill="none" stroke="#bdf6eb" stroke-width="3.5" stroke-linecap="round"/>
      <path d="m13 14 5 3-5 3 5 3" fill="none" stroke="#8ae5d7" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  'bid-analyzer': {
    colors: ['#f5b04d', '#a64226'],
    shape: `<path d="M17 7h21l11 11v28a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4Z" fill="#fff9ee"/>
      <path d="M38 7v9a2 2 0 0 0 2 2h9" fill="#ffdca6"/>
      <path d="M21 20h12M21 27h18M21 34h9" fill="none" stroke="#a75a2f" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="39" cy="39" r="9.5" fill="#2c2861" stroke="#fff9ee" stroke-width="3.5"/>
      <path d="m46 46 8.5 8.5" fill="none" stroke="#2c2861" stroke-width="5" stroke-linecap="round"/>
      <path d="m34.5 39.5 3 3 5.5-6.5" fill="none" stroke="#ffe9b8" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  'road-slope': {
    colors: ['#0bafd7', '#12577e'],
    shape: `<path d="M8 51C9 34 30 32 22 12h9c12 19-8 26 1 39z" fill="#123a60"/>
      <path d="M8 51C9 34 30 32 22 12m9 0c12 19-8 26 1 39" fill="none" stroke="#fff" stroke-width="3.3" stroke-linecap="round"/>
      <path d="M26.5 13C37 32 18 34 20 50" stroke="#ffdf70" fill="none" stroke-width="2.5" stroke-dasharray="6 5"/>
      <path d="M47 13c-2 5-8 10-8 15a8 8 0 1 0 16 0c0-5-6-10-8-15" fill="#b8f7ff"/>
      <path d="m40 43 7 7 7-7" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`
  },
  'word-format': {
    colors: ['#359df9', '#1446bf'],
    shape: `<path d="M18 9h18l12 12v30a4 4 0 0 1-4 4H18a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4" fill="#f8fcff"/>
      <path d="M36 9v9a3 3 0 0 0 3 3h9" fill="#9bd1ff"/>
      <path d="M22 20h7m-7 9h18m-18 8h10m-10 8h6" fill="none" stroke="#2164c4" stroke-width="3.7" stroke-linecap="round"/>
      <circle cx="46" cy="45" r="12" fill="#007d71"/>
      <path d="m40 45 4 4 8-9" fill="none" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"/>`
  }
};

function svg({colors, shape}) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 64 64">
    <defs>
      <linearGradient id="tile" x1=".2" y1="0" x2=".7" y2="1">
        <stop stop-color="${colors[0]}"/><stop offset="1" stop-color="${colors[1]}"/>
      </linearGradient>
    </defs>
    <rect x=".5" y=".5" width="63" height="63" rx="15" fill="url(#tile)" stroke="#fff" stroke-opacity=".26"/>
    ${shape}
  </svg>`;
}

app.disableHardwareAcceleration();
app.whenReady().then(async () => {
  const dir = path.resolve(__dirname, '../build/tool-icons');
  fs.mkdirSync(dir, {recursive:true});
  const win = new BrowserWindow({show:false, webPreferences:{sandbox:true, nodeIntegration:false}});
  await win.loadURL('about:blank');
  for (const [id, source] of Object.entries(artwork)) {
    const uri = 'data:image/svg+xml;base64,' + Buffer.from(svg(source)).toString('base64');
    const png = await win.webContents.executeJavaScript(`(async () => {
      const img = new Image();
      img.src = ${JSON.stringify(uri)};
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 256;
      canvas.getContext('2d').drawImage(img, 0, 0);
      return canvas.toDataURL('image/png').split(',')[1];
    })()`);
    fs.writeFileSync(path.join(dir, id+'.png'), Buffer.from(png, 'base64'));
  }
  console.log('Rendered', Object.keys(artwork).length, 'tool icons');
  win.destroy();
}).then(() => app.exit(0), error => { console.error(error); app.exit(1); });
