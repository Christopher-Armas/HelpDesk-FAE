# Ayudas de campos pendientes de rehacer

Fecha: 2026-11-30 (PC de casa de Christopher).

**Estado: completado el 2026-11-30.** Se conserva la lista original como registro de lo retirado.
Las ayudas se repusieron con Tooltip mediante CampoConAyuda, EtiquetaConAyuda y AyudaControl,
con el mismo estilo de BotonConAyuda. Por aclaracion posterior del usuario, se retiraron tambien
las instrucciones grises persistentes que repetian esas ayudas, incluida la respuesta obligatoria
pendiente. El motivo se consulta en el campo y en el boton desactivado. Los avisos reales de fin
de ano y los errores de validacion siguen visibles. Quitar subseccion permanece como accion utilizable.
Se retiro el CSS que hacia flotar y ocultaba `extra`, para evitar dos globos simultaneos.
Detalle actualizado en `AYUDAS_2026-11-30.md`.

Christopher pidio quitar todas las notas de ayuda de los campos que salian como recuadro gris al
pasar el mouse (prop `extra` de `Form.Item`) y rehacerlas con el estilo de las notas de los botones
(`BotonConAyuda`, Tooltip de Ant Design). Esas notas ya se quitaron del codigo. Esta lista conserva
cada texto, su condicion y donde estaba, para rehacerlas con ese estilo.

En la retirada inicial se dejaron sin tocar (registro historico; el estado vigente esta arriba):

- La nota de "¿Cuál es su problema?" en Altas (`NuevoTicket.tsx`, "No tiene un equipo asignado en
  el inventario..."), que es parte del trabajo de ayudas ya en curso.
- El boton "Quitar subsección" de Altas (`NuevoTicket.tsx`, campo Subsección): usa `extra`, pero no
  es una nota sino una accion.
- El estilo CSS de `.ant-form-item-extra` (main.css y oscuro.css) quedo como estaba antes.

Las lineas son aproximadas: se refieren al lugar donde estaba el `Form.Item`.

## Altas (pages/usuario/NuevoTicket.tsx)

| Campo | Texto | Cuando se mostraba |
|---|---|---|
| Reparto (paso 1) | `El ticket se asigna al reparto de la persona: ${persona.reparto}.` | Cuando ya hay persona elegida |
| ¿La persona deja el equipo en TICs? | `En los últimos ${recepcion?.dias} días del año no se reciben equipos: su plazo pasaría al año siguiente. Registre el ticket sin dejar el equipo.` | `sinRecibirEquipos` (fin de año) |
| ¿La persona deja el equipo en TICs? | Desde ahora corren 7 días para solucionarlo. Si no, el sistema avisa que hay que devolver el equipo. | `equipoEnTics` (respondio que si) |
| ¿La persona deja el equipo en TICs? | Responda para poder registrar el ticket. | `faltaRespuestaEquipo` (sin responder) |
| ¿Quién deja el equipo? | Casi siempre es el mismo solicitante. Si lo trae otra persona, escriba su cédula. | Siempre |

Actualizacion posterior: el aviso de fin de año sigue visible porque informa una restriccion real.
Por pedido expreso del usuario, la instruccion neutral de responder va solo en la ayuda del campo
y del boton desactivado. No repetirla como nota gris debajo de las opciones.

## Atención técnica (components/PanelTicket.tsx)

| Campo | Texto | Cuando se mostraba |
|---|---|---|
| ¿Quién se lleva el equipo? (al entregar el equipo) | Casi siempre es el mismo solicitante. Si lo retira otra persona, escriba su cédula. | Siempre |
| ¿Quién se lleva el equipo? (al devolver el equipo sin reparar) | Casi siempre es el mismo solicitante. Si lo retira otra persona, escriba su cédula. | Siempre |
| ¿Quién trae el equipo? (cuando el equipo llega despues) | Casi siempre es el mismo solicitante. Si lo trae otra persona, escriba su cédula. | Siempre |

## Modificación (pages/admin/Modificacion.tsx)

| Campo | Texto | Cuando se mostraba |
|---|---|---|
| ¿Dejó el equipo en TICs? | `En los últimos ${recibe.dias} días del año no se reciben equipos.` | `recibe && !recibe.permitido && !teniaEquipo` |
| ¿Dejó el equipo en TICs? | El cambio se guarda con "Guardar cambios". | En los demas casos |
| ¿Quién trae el equipo? | El equipo ya se había entregado. Si lo trae otra persona, escriba su cédula. | Siempre |

## Ficha del equipo (pages/admin/equipos/panel/FormularioEquipo.tsx)

La funcion `texto(name, label, max)` armaba los campos de texto; tenia un cuarto parametro `ayuda`
que se quito.

| Campo | Texto | Cuando se mostraba |
|---|---|---|
| Código del bien | El de Contraloría, si lo tiene | Siempre |
| Nombre del dispositivo | Como se ve en la red | Siempre |
| Nombre de usuario | Con el que se entra a Windows | Siempre |
| RAM | Por ejemplo 8 GB | Siempre |
| Disco | Por ejemplo 500 GB | Siempre |
| Directoría | Si no existe, pida al administrador que la cree. | Solo si quien usa la ficha no es administrador (`!esAdmin`) |
