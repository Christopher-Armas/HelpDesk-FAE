# Correcciones de SonarQube

Guía de continuidad para Codex y Claude. Actualizar este archivo después de cada nueva revisión para que cualquiera pueda retomar el trabajo sin repetir cambios.

## Estado

- Proyecto local: `helpdesk-fae`, SonarQube en `http://localhost:9000/dashboard?id=helpdesk-fae`.
- Rama: `main`, sincronizada con `origin/main` antes de corregir.
- Código base del análisis: `7f225383ed54cc8fdc5906e48152830296fe4fd6` (20 de noviembre de 2026 UTC). El escaneo incluyó los cambios locales descritos abajo.
- Resultado inicial: 42 hallazgos abiertos: 31 de promesas, 4 de expresiones regulares, 2 de accesibilidad, 2 de precedencia, 1 de máscara de red, 1 de idioma HTML y 1 de CSP.
- Último escaneo: **1 hallazgo abierto**, el de CSP indicado en «Pendiente». Los otros 41 se cerraron como corregidos.
- SonarQube analizó TypeScript, CSS y HTML; no analizó las migraciones SQL.
- El quality gate aparece en ERROR por `new_coverage = 0.0` frente al mínimo de 80 %. No se proporcionó un informe de cobertura.

## Correcciones realizadas y motivo

### Promesas sin manejo explícito

En los 31 puntos señalados se hizo explícito cuándo la promesa se espera, se maneja dentro de la función o se descarta deliberadamente con `void`. Las cargas periódicas de pantalla ya capturan sus errores; los fallos al abrir una ventana, revisar la conexión o limitar el zoom ahora se anotan en el registro local. El cierre de sesión muestra un aviso si falla.

Archivos principales: `src/main/avisos.ts`, `src/main/bloqueos.ts`, `src/main/conexion.ts`, `src/main/index.ts`, `src/renderer/src/App.tsx`, `src/renderer/src/components/CampanaAvisos.tsx`, `src/renderer/src/components/EquiposDevueltos.tsx`, `src/renderer/src/components/OrdenConsulta.tsx`, `src/renderer/src/components/SelectorAbreviado.tsx`, `src/renderer/src/pages/admin/Atencion.tsx`, `Consulta.tsx`, `Escalafon.tsx`, `EtapaSinSolucion.tsx`, `Usuarios.tsx`, `equipos/ConsultaEquipos.tsx`, `equipos/panel/PanelEquipos.tsx` y `reportes/InformeTecnico.tsx`.

### Expresiones regulares y precedencia

- `src/shared/registroErrores.ts`: el ocultamiento de correos recorre el texto una vez y reemplaza las direcciones válidas; evita una expresión que Sonar consideró costosa.
- `src/shared/informeTecnico.ts`: unir líneas y separar marca/modelo ahora se hace con operaciones de cadena, manteniendo el formato del informe.
- `src/shared/plantillaEquipos.ts`: la validación de IP separa los cuatro octetos y comprueba sus dígitos y rango; la validación de correo comprueba `@`, dominio, punto y espacios sin una expresión ambigua.
- `src/shared/inventario.ts`: se agruparon las alternativas `IP`/`DIRECCIONIP` y `MEMORIA`/`RAM` para dejar clara la precedencia sin cambiar qué encabezados coinciden.

### Otros hallazgos

- `src/shared/buscarServidor.ts`: la máscara mínima de red se expresa como `0xffffff00`, que representa la misma red `/24` sin parecer una IP de equipo fija.
- `src/renderer/index.html`: se agregó `lang="es"` para lectores de pantalla y herramientas de idioma.
- `src/renderer/src/components/CampanaAvisos.tsx`: las dos filas clicables ahora son botones nativos, utilizables con teclado.

## Pendiente: CSP de estilos

Sonar mantiene abierto `Web:S7039` en `src/renderer/index.html:8` por `style-src 'unsafe-inline'`. Se conserva por ahora: las pantallas usan atributos de estilo de React y Ant Design genera estilos durante la ejecución. Quitar la directiva sin migrar esos estilos puede dejar partes de la interfaz sin formato. La política de scripts continúa limitada a `script-src 'self'`.

Para resolverlo por completo, primero habría que migrar los estilos en línea a clases CSS y configurar los estilos dinámicos de Ant Design con nonce. Hacerlo requiere revisar visualmente la app Electron antes de retirar `unsafe-inline`. No añadir `NOSONAR` ni cerrar la alerta manualmente.

## Verificación

- `npm run typecheck`: pasó para proceso principal y renderer.
- ESLint dirigido a los archivos corregidos: pasó sin errores.
- `npm run lint -- --quiet`: pasó en todo el repositorio. En `scripts/crear_clave_firma.mjs` se documentó una excepción local porque ESLint exige anotaciones TypeScript de retorno que no son válidas en un módulo `.mjs`; el archivo conserva su sintaxis JavaScript.
- `git diff --check`: pasó.
- No se ejecutaron pruebas automatizadas en esta sesión.
- El escáner temporal se eliminó y el token temporal de SonarQube se revocó después de cada análisis.

## Para continuar

1. Leer esta guía y `BITACORA.md`.
2. Si se va a resolver CSP, migrar primero los estilos en línea y probar visualmente la app.
3. Para que el quality gate pueda pasar, configurar y generar cobertura de pruebas; no declarar cobertura artificial.
4. Volver a analizar el proyecto y actualizar el estado y la fecha de esta guía.
