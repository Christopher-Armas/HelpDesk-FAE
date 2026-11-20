const { contextBridge, ipcRenderer } = require('electron')
contextBridge.exposeInMainWorld('api', {
  info: () => ipcRenderer.invoke('info'),
  listar: () => ipcRenderer.invoke('listar'),
  registrar: (problema) => ipcRenderer.invoke('registrar', problema),
  cambiarEstado: (id, estado) => ipcRenderer.invoke('cambiar-estado', id, estado),
  cambiarServidor: (host) => ipcRenderer.invoke('cambiar-servidor', host),
  buscarServidor: () => ipcRenderer.invoke('buscar-servidor'),
  alAviso: (fn) => ipcRenderer.on('aviso', (_e, aviso) => fn(aviso)),
  alEstado: (fn) => ipcRenderer.on('estado', (_e, estado) => fn(estado))
})
