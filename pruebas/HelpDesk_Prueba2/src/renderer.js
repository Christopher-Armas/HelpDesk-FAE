const $ = (id) => document.getElementById(id)
let idsConocidos = null
function escapar(texto) {
  const div = document.createElement('div')
  div.textContent = texto ?? ''
  return div.innerHTML
}
function mensajeError(err) {
  return String(err?.message ?? err).replace(/^Error invoking remote method '[^']+': (Error: )?/, '')
}
function avisar(texto) {
  const div = document.createElement('div')
  div.className = 'aviso'
  div.textContent = texto
  $('avisos').append(div)
  setTimeout(() => div.remove(), 4000)
}
const formatoHora = new Intl.DateTimeFormat('es-EC', { dateStyle: 'short', timeStyle: 'medium' })
const claseEstado = { PENDIENTE: 'pendiente', 'EN PROCESO': 'proceso', ARCHIVADO: 'archivado' }
let tickets = []
let filtro = ''
let resaltar = null
function acciones(t) {
  const botones = []
  if (t.estado === 'PENDIENTE')
    botones.push(`<button data-id="${t.id}" data-estado="EN PROCESO">Poner en proceso</button>`)
  if (t.estado !== 'ARCHIVADO')
    botones.push(`<button data-id="${t.id}" data-estado="ARCHIVADO">Archivar</button>`)
  return `<div class="acciones">${botones.join('')}</div>`
}
function dibujar() {
  for (const boton of $('filtros').querySelectorAll('button')) {
    const f = boton.dataset.filtro
    boton.classList.toggle('activo', f === filtro)
    boton.querySelector('span').textContent = tickets.filter((t) => !f || t.estado === f).length
  }
  const visibles = tickets.filter((t) => !filtro || t.estado === filtro)
  if (visibles.length === 0) {
    $('tickets').innerHTML = '<tr><td colspan="6" class="pc">No hay tickets.</td></tr>'
    return
  }
  $('tickets').innerHTML = visibles
    .map(
      (t) => `
      <tr class="${t.id === resaltar || (idsConocidos && !idsConocidos.has(t.id)) ? 'nuevo' : ''}">
        <td class="num">${t.numero}</td>
        <td>${escapar(t.problema)}</td>
        <td class="pc">${escapar(t.equipo)}</td>
        <td class="pc">${formatoHora.format(new Date(t.creado_en))}</td>
        <td><span class="estado ${claseEstado[t.estado]}">${escapar(t.estado)}</span></td>
        <td>${acciones(t)}</td>
      </tr>`
    )
    .join('')
}
async function cargar(idResaltar = null) {
  try {
    tickets = await api.listar()
  } catch (err) {
    $('tickets').innerHTML = `<tr><td colspan="6" class="error">${escapar(mensajeError(err))}</td></tr>`
    return
  }
  resaltar = idResaltar
  dibujar()
  idsConocidos = new Set(tickets.map((t) => t.id))
  resaltar = null
}
$('filtros').addEventListener('click', (e) => {
  const boton = e.target.closest('button')
  if (!boton) return
  filtro = boton.dataset.filtro
  dibujar()
})
$('tickets').addEventListener('click', async (e) => {
  const boton = e.target.closest('button[data-estado]')
  if (!boton) return
  boton.disabled = true
  try {
    await api.cambiarEstado(Number(boton.dataset.id), boton.dataset.estado)
  } catch (err) {
    avisar(mensajeError(err))
    cargar()
  }
})
$('btnRegistrar').addEventListener('click', async () => {
  $('error').textContent = ''
  const problema = $('problema').value.trim()
  if (!problema) {
    $('error').textContent = 'Escriba el problema.'
    return
  }
  try {
    await api.registrar(problema)
    $('problema').value = ''
    $('problema').focus()
  } catch (err) {
    $('error').textContent = mensajeError(err)
  }
})
api.alAviso(async (aviso) => {
  await cargar(aviso.id)
  const numero = String(aviso.id).padStart(3, '0')
  avisar(
    aviso.accion === 'INSERT'
      ? `Ticket ${numero} registrado en ${aviso.equipo}`
      : `Ticket ${numero} ahora está ${aviso.estado}`
  )
})
let estabaConectado = false
function mostrarEstado(estado) {
  const pastilla = $('conexion')
  pastilla.classList.toggle('ok', Boolean(estado.conectado))
  pastilla.classList.toggle('buscando', Boolean(estado.buscando))
  pastilla.textContent = estado.conectado
    ? `Conectado a ${estado.servidor}`
    : estado.buscando
      ? 'Buscando servidor…'
      : `Sin conexión${estado.servidor ? ` a ${estado.servidor}` : ''}`
  const detalle = $('detalle')
  detalle.hidden = estado.conectado || !estado.mensaje
  detalle.textContent = estado.mensaje ?? ''
  detalle.classList.toggle('buscando', Boolean(estado.buscando))
  $('btnBuscar').disabled = Boolean(estado.buscando)
}
api.alEstado((estado) => {
  mostrarEstado(estado)
  if (estado.conectado && !estabaConectado) cargar()
  estabaConectado = Boolean(estado.conectado)
})
$('btnBuscar').addEventListener('click', () => api.buscarServidor())
$('btnServidor').addEventListener('click', async () => {
  const info = await api.info()
  const dlg = $('dlgServidor')
  $('ipServidor').value = info.servidor ?? ''
  dlg.returnValue = ''
  dlg.showModal()
  dlg.addEventListener(
    'close',
    async () => {
      const ip = $('ipServidor').value.trim()
      if (dlg.returnValue === 'aceptar' && ip) await api.cambiarServidor(ip)
    },
    { once: true }
  )
})
api.info().then((info) => {
  $('equipo').textContent = `Esta PC: ${info.equipo}`
  mostrarEstado(info)
  estabaConectado = Boolean(info.conectado)
  if (info.conectado) cargar()
})
