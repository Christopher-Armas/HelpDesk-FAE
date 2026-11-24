// Captura la ventana de HelpDesk por el puerto de depuracion local
const fs = require('fs')
const [, , accion, arg] = process.argv
;(async () => {
  const lista = await (await fetch('http://127.0.0.1:9333/json')).json()
  const pag = lista.find((t) => t.type === 'page')
  const ws = new WebSocket(pag.webSocketDebuggerUrl)
  let id = 0
  const pend = new Map()
  ws.onmessage = (e) => { const m = JSON.parse(e.data); if (pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id) } }
  await new Promise((r) => (ws.onopen = r))
  const enviar = (method, params = {}) => new Promise((r) => { const n = ++id; pend.set(n, r); ws.send(JSON.stringify({ id: n, method, params })) })
  if (accion === 'foto') {
    const r = await enviar('Page.captureScreenshot', { format: 'png' })
    fs.writeFileSync(arg, Buffer.from(r.result.data, 'base64'))
    console.log('foto', arg)
  } else if (accion === 'ir') {
    const r = await enviar('Runtime.evaluate', { expression: `location.hash = '#${arg}'; location.href` })
    console.log(r.result.result.value)
  } else if (accion === 'eval') {
    const r = await enviar('Runtime.evaluate', { expression: arg, returnByValue: true })
    console.log(JSON.stringify(r.result.result.value))
  }
  ws.close()
})()
