# Revisión de ayudas de todas las pantallas

Fecha: 2026-12-01.

## Criterio vigente

El usuario aclaró que la revisión debe cubrir toda la aplicación. La uniformidad del estilo no implica añadir ayuda a cada control. Una nota debe aclarar una ambigüedad, el alcance de una operación, un efecto que no resulta evidente o un requisito que impide continuar.

Se retiran las explicaciones de Cerrar, Cancelar, Volver, Abrir, buscar, limpiar filtros y campos con nombre evidente. Los botones que solo tienen icono conservan nombres breves y sus etiquetas de accesibilidad. Se mantienen ayudas sobre exportaciones, identificación TIC frente al código del bien, plazos, recuperación, permisos, respaldos, cambios del escalafón y acciones que modifican datos.

## Alcance y cambios

- Revisadas 377 declaraciones de ayuda en 72 archivos, incluidas las plantillas compartidas; también las ayudas generadas desde diccionarios y las acciones de los menús de cuentas.
- Retiradas 189 declaraciones repetitivas en 55 archivos. Otras ocho entradas obvias retiradas de los diccionarios de registro y ficha del equipo.
- Acortadas las notas de notificaciones, perfil, opciones y calendario. Actualizar datos solo tiene una nota breve cuando aparece como icono sin texto. Guardar equipo conserva ayuda si faltan datos; al estar completo no repite la etiqueta.
- BotonConAyuda devuelve el botón directamente cuando no tiene ayuda, evitando un Tooltip vacío y un foco adicional en botones desactivados sin información que consultar.
- Conservados los cambios previos de diseño, prioridad, equipos y selección mediante tarjetas. No se retiraron avisos de error, datos, restricciones ni confirmaciones.

## Comprobaciones

- Comparación estática de 727 atributos funcionales entre los archivos anteriores y los modificados: mismos manejadores, valores, nombres de campo, reglas, desactivación, obligatoriedad y mensajes de validación. No aparecieron diferencias.
- Conservadas las claves de las listas al retirar sus envoltorios de ayuda.
- ESLint de los 58 archivos modificados, tipos de ambos procesos, compilación y diff correctos. Persiste el aviso previo del renderer, alrededor de 1,69 MB.
- No se agregaron ni ejecutaron suites o pruebas funcionales. La revisión visual queda pendiente en la aplicación tras su siguiente reinicio normal.
- Sin cambios de base, Windows, commit ni push durante este ajuste. La ventana en uso no se reinició.

## Inventario revisado

Las cifras cuentan declaraciones en código; una plantilla puede generar varios controles. Cero retiradas significa que se conservó una ayuda útil o que el archivo define el componente compartido. Los ocho cambios de diccionarios se describen arriba.

| Archivo | Declaraciones revisadas | Retiradas |
|---|---:|---:|
| App.tsx | 1 | 0 |
| components/AyudaControl.tsx | 1 | 0 |
| components/BotonConAyuda.tsx | 1 | 0 |
| components/BotonesVentana.tsx | 3 | 3 |
| components/BotonOpcion.tsx | 1 | 0 |
| components/BotonRecargar.tsx | 1 | 0 |
| components/BotonVolver.tsx | 1 | 1 |
| components/CambiarClave.tsx | 1 | 0 |
| components/CampanaAvisos.tsx | 3 | 2 |
| components/CampoCedula.tsx | 7 | 6 |
| components/CampoConAyuda.tsx | 1 | 0 |
| components/CampoPersonaEquipo.tsx | 3 | 3 |
| components/CifraWidget.tsx | 1 | 0 |
| components/EquipoRapido.tsx | 7 | 1 |
| components/EquiposAsignados.tsx | 7 | 3 |
| components/EtiquetaConAyuda.tsx | 1 | 0 |
| components/InterruptorTema.tsx | 1 | 1 |
| components/MenuAcciones.tsx | 2 | 0 |
| components/MenuPerfil.tsx | 3 | 2 |
| components/PanelTicket.tsx | 22 | 8 |
| components/PantallaConError.tsx | 2 | 1 |
| components/PrioridadTicket.tsx | 1 | 0 |
| components/RestaurarDesdeInicio.tsx | 1 | 0 |
| components/RevisionPc.tsx | 2 | 2 |
| components/SelectorAbreviado.tsx | 2 | 1 |
| components/SelectorEquipoTicket.tsx | 8 | 6 |
| components/SelectorReparto.tsx | 1 | 1 |
| components/SelectorTecnico.tsx | 1 | 1 |
| components/TituloWidget.tsx | 1 | 0 |
| pages/admin/Atencion.tsx | 3 | 1 |
| pages/admin/Bajas.tsx | 9 | 6 |
| pages/admin/Conexiones.tsx | 4 | 1 |
| pages/admin/Consulta.tsx | 15 | 9 |
| pages/admin/CuentasSolicitantes.tsx | 8 | 5 |
| pages/admin/EncerarSistema.tsx | 4 | 2 |
| pages/admin/equipos/CargarInventario.tsx | 11 | 6 |
| pages/admin/equipos/ConsultaEquipos.tsx | 5 | 2 |
| pages/admin/equipos/EquiposSinResponsable.tsx | 6 | 3 |
| pages/admin/equipos/IngresarEquipo.tsx | 1 | 1 |
| pages/admin/equipos/panel/DetalleComponente.tsx | 4 | 3 |
| pages/admin/equipos/panel/FormularioEquipo.tsx | 9 | 6 |
| pages/admin/equipos/panel/MovimientoEquipo.tsx | 2 | 1 |
| pages/admin/equipos/panel/PanelEquipos.tsx | 12 | 3 |
| pages/admin/equipos/panel/RastreoEquipos.tsx | 15 | 9 |
| pages/admin/equipos/panel/ResumenParque.tsx | 4 | 1 |
| pages/admin/equipos/panel/SelectorCustodio.tsx | 5 | 5 |
| pages/admin/equipos/ReporteEquipos.tsx | 14 | 10 |
| pages/admin/Escalafon.tsx | 6 | 3 |
| pages/admin/EtapaSinSolucion.tsx | 3 | 0 |
| pages/admin/FirmasOrden.tsx | 5 | 2 |
| pages/admin/HabilitarSolicitantes.tsx | 9 | 5 |
| pages/admin/Modificacion.tsx | 17 | 8 |
| pages/admin/PrioridadGrados.tsx | 1 | 0 |
| pages/admin/RegistroActividad.tsx | 4 | 3 |
| pages/admin/RegistroErrores.tsx | 3 | 1 |
| pages/admin/reportes/ControlNumeracion.tsx | 3 | 1 |
| pages/admin/reportes/InformePeriodo.tsx | 4 | 2 |
| pages/admin/reportes/InformeTecnico.tsx | 12 | 6 |
| pages/admin/reportes/RangoFechas.tsx | 5 | 2 |
| pages/admin/reportes/ResumenReparto.tsx | 4 | 1 |
| pages/admin/reportes/VistaAnulados.tsx | 9 | 4 |
| pages/admin/reportes/VistaPasos.tsx | 9 | 7 |
| pages/admin/Reportes.tsx | 1 | 1 |
| pages/admin/RespaldoUsb.tsx | 2 | 1 |
| pages/admin/RestaurarSistema.tsx | 2 | 0 |
| pages/admin/Usuarios.tsx | 14 | 5 |
| pages/ConfiguracionInicial.tsx | 8 | 3 |
| pages/Login.tsx | 1 | 0 |
| pages/ProblemasComunes.tsx | 1 | 1 |
| pages/usuario/NuevoTicket.tsx | 28 | 13 |
| pages/usuario/PortalUsuario.tsx | 7 | 3 |
| utils/avisoGuardado.tsx | 1 | 1 |
