/**
 * Minimal browser host for the existing plugin React page.
 *
 * The page itself (src/client.jsx -> client.js) was originally written for a
 * DSH client slot.  This host only supplies the three things that page needs:
 * localized text, an RPC function and a no-op goBack.  The RPC function talks
 * to standalone/server.mjs, which forwards to lib/platform-api.js.
 */

import React from 'react'
import { createRoot } from 'react-dom/client'

const moduleDefinition = window.__STANDARDS_CLIENT_MODULE__
if (!moduleDefinition || typeof moduleDefinition.factory !== 'function') {
  throw new Error('client.js 未加载：缺少 __STANDARDS_CLIENT_MODULE__')
}

let dictionary = null
let MainPage = null

function translate(key, params) {
  const template = dictionary && dictionary[key]
  if (template === undefined) return key
  if (!params) return template
  return String(template).replace(/\{(\w+)\}/g, (match, name) => (
    params[name] === undefined ? match : String(params[name])
  ))
}

async function rpc(endpoint, payload, signal) {
  const response = await fetch('/api/standards-updates/' + encodeURIComponent(endpoint), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload ?? {}),
    signal,
  })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return await response.json()
}

const plugin = moduleDefinition.factory(name => {
  if (name === 'react') return React
  throw new Error('不支持的前端依赖: ' + name)
})

plugin.apply({
  effect(fn) {
    try { fn() } catch (error) { console.error(error) }
  },
  locale: {
    register(_namespace, messages) {
      dictionary = messages.zh || messages.en || null
      return () => {}
    },
    bind() {
      return translate
    },
  },
  slots: {
    inject(_name, callback) {
      try { return callback() } catch (error) { console.error(error); return () => {} }
    },
    register(options, component) {
      if (options && options.name === 'main') MainPage = component
      return () => {}
    },
  },
  connection: {
    rpc: {
      call(_channel, endpoint, payload, signal) {
        return rpc(endpoint, payload, signal)
      },
    },
  },
  layout: {
    panelInfo: { getSnapshot: () => ({ activePanelId: null }) },
    selectPanel() {},
  },
})

if (!MainPage) throw new Error('未能加载新能源规范更新页面')

createRoot(document.getElementById('root')).render(
  React.createElement(MainPage, {
    t: translate,
    rpc,
    goBack() {
      // In the standalone page this button is hidden by standalone.css;
      // other hosts can provide their own navigation callback.
    },
  }),
)
