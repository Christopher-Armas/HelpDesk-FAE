// Recorre pantallas por su ruta, difumina tablas y valores y saca una foto de cada una
const fs = require('fs')
const rutas = process.argv.slice(3)
const carpeta = process.argv[2]
const esperar = (ms) => new Promise((r) => setTimeout(r, ms))
const ESTILO = `(() => { let s = document.getElementById('difuminar'); if (!s) { s = document.createElement('style'); s.id = 'difuminar'; document.head.appendChild(s) }
 s.textContent = '.ant-table-tbody td, .ant-descriptions-item-content, .ant-list-item, .ant-select-selection-item, .ant-tag-blue, .ant-input:not(:placeholder-shown), .difuminar-nombre { filter: blur(5px) !important; }'; document.querySelectorAll('.ant-card').forEach((c) => { const h = c.querySelector('.ant-card-head'); if (h && /por técnico/i.test(h.textContent)) c.querySelectorAll('.ant-card-body li').forEach((l) => l.classList.add('difuminar-nombre')) }); return true })()`
;(async () => {
  const lista = await (await fetch('http://127.0.0.1:9333/json')).json()
  const ws = new WebSocket(lista.find((t) => t.type === 'page').webSocketDebuggerUrl)
  let id = 0
  const pend = new Map()
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
  await new Promise((r) => (ws.onopen = r))
  const enviar = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  for (const ruta of rutas) {
    await enviar('Runtime.evaluate', { expression: `location.hash = '#/${ruta}'` })
    await esperar(ruta === 'backup' ? 12000 : 3500)
    await enviar('Runtime.evaluate', { expression: ESTILO })
    await esperar(300)
    const r = await enviar('Page.captureScreenshot', { format: 'png' })
    const nombre = ruta.replace(/^\//, '') || 'inicio'
    fs.writeFileSync(`${carpeta}/${nombre}.png`, Buffer.from(r.result.data, 'base64'))
    const t = await enviar('Runtime.evaluate', { expression: 'location.hash', returnByValue: true })
    console.log(nombre, t.result.result.value)
  }
  await enviar('Runtime.evaluate', { expression: "document.getElementById('difuminar')?.remove(); location.hash = '#/altas'" })
  ws.close()
})()
