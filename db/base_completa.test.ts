// Prueba la base completa (db/base_completa.sql, que equivale a las migraciones 001 a 080) en un
// esquema temporal, dentro de una transaccion que al final se deshace: no queda nada en la base real.
// Necesita config.json (usuario postgres) y el escalafon cargado.
import { readFileSync } from 'fs'
import { join } from 'path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Client } from 'pg'

const raiz = join(__dirname, '..')
// Seccion "admin" de config.json (postgres): la prueba crea un esquema temporal
const archivoConfig = JSON.parse(readFileSync(join(raiz, 'config.json'), 'utf-8'))
const config = archivoConfig.admin ?? archivoConfig.db
// La base completa se crea en el esquema de la prueba en vez de public. pgcrypto ya esta en public.
const baseCompleta = readFileSync(join(__dirname, 'base_completa.sql'), 'utf-8')
  .replace(/^SELECT pg_catalog\.set_config\('search_path', '', false\);$/m, '')
  .replace(/^(CREATE EXTENSION|COMMENT ON EXTENSION) .*$/gm, '')
  .replaceAll('public.', 'verif_migraciones.')
  .replaceAll("SET search_path TO 'public'", "SET search_path TO 'verif_migraciones', 'public'")

const db = new Client(config)

async function uno<T>(sql: string, valores: unknown[] = []): Promise<T> {
  const { rows } = await db.query(sql, valores)
  return rows[0] as T
}

// Ejecuta algo que debe fallar sin romper la transaccion de la prueba
async function debeFallar(sql: string, valores: unknown[], patron: RegExp): Promise<void> {
  await db.query('SAVEPOINT intento')
  try {
    await db.query(sql, valores)
  } catch (err) {
    await db.query('ROLLBACK TO SAVEPOINT intento')
    expect((err as Error).message).toMatch(patron)
    return
  }
  throw new Error(`Se esperaba un error y no lo hubo: ${sql}`)
}

let cedulaSinTelefono: string
let cedulaConTelefono: string
let tecnico: number

async function nuevoTicket(cedula = cedulaConTelefono): Promise<number> {
  const fila = await uno<{ id: number }>(
    `INSERT INTO tickets (cedula, telefono, descripcion, pc_registro)
     VALUES ($1, '0991234567', 'No enciende', 'PC-PRUEBA') RETURNING id`,
    [cedula]
  )
  return fila.id
}

const estado = async (id: number): Promise<number> =>
  (await uno<{ estado_id: number }>('SELECT estado_id FROM tickets WHERE id = $1', [id])).estado_id

beforeAll(async () => {
  await db.connect()
  await db.query('BEGIN')
  await db.query('CREATE SCHEMA verif_migraciones')
  await db.query('SET LOCAL search_path TO verif_migraciones, public')
  await db.query(baseCompleta)
  // El escalafon no viene en la base completa: se copia el de la base real (grados con su prioridad)
  await db.query('INSERT INTO repartos (id, nombre) SELECT id, nombre FROM public.repartos')
  await db.query(
    'INSERT INTO grados (id, nombre, prioridad) SELECT id, nombre, prioridad FROM public.grados'
  )
  await db.query(
    `INSERT INTO personal (cedula, nombres, sexo, telefono, reparto_id, grado_id)
     SELECT cedula, nombres, sexo, telefono, reparto_id, grado_id FROM public.personal`
  )
  await db.query("SELECT setval('repartos_id_seq', (SELECT max(id) FROM repartos))")
  await db.query("SELECT setval('grados_id_seq', (SELECT max(id) FROM grados))")
  // Como en la base real (usuario_app.sql): el escalafon se lee, nunca se escribe directo
  await db.query('GRANT SELECT ON repartos, grados TO helpdesk_app')
  cedulaSinTelefono = (
    await uno<{ cedula: string }>('SELECT cedula FROM personal WHERE telefono IS NULL LIMIT 1')
  ).cedula
  cedulaConTelefono = (
    await uno<{ cedula: string }>(
      `SELECT cedula FROM personal WHERE telefono ~ '^09[0-9]{8}$' AND telefono <> '0991234567' LIMIT 1`
    )
  ).cedula
  tecnico = (
    await uno<{ id: number }>(
      `INSERT INTO tecnicos (nombres) VALUES ('TÉCNICO DE PRUEBA') RETURNING id`
    )
  ).id
})

afterAll(async () => {
  await db.query('ROLLBACK')
  await db.end()
})

describe('migraciones', () => {
  it('aplica todas las migraciones en orden', async () => {
    const { versiones } = await uno<{ versiones: string[] }>(
      'SELECT array_agg(version ORDER BY version) AS versiones FROM migraciones'
    )
    expect(versiones).toEqual([
      '001_tablas_iniciales',
      '002_categoria_al_solucionar',
      '003_reservar_numero',
      '004_agregar_tecnico',
      '005_plazo_desde_recepcion',
      '006_plazo_desde_altas_y_avisos',
      '007_imagenes',
      '008_motivo_devolucion',
      '009_actualizar_personal',
      '010_quien_deja_equipo',
      '011_reabrir_con_equipo',
      '012_categorias_red_soporte_mantenimiento',
      '013_entrega_equipo_solucionado',
      '014_modificacion',
      '015_directoria_seccion',
      '016_abreviado_maximo_10',
      '017_administradores',
      '018_clave_temporal_y_recuperacion',
      '019_corregir_directorias',
      '020_subseccion',
      '021_actualizar_escalafon',
      '022_codigo_equipo',
      '023_ingresos_y_conservacion',
      '024_catalogo_directorias',
      '025_cedula_quien_deja_y_retira',
      '026_quitar_dirlog',
      '027_correo_y_hojas_firmadas',
      '028_hoja_escaneada_y_correo_del_tecnico',
      '029_plazo_por_estado',
      '030_quitar_correo_y_hojas_firmadas',
      '031_cierre_de_anio',
      '032_control_de_claves',
      '033_equipos',
      '034_numeracion_por_anio',
      '035_inventario_flexible',
      '036_directoria_del_equipo',
      '037_registrar_equipo',
      '038_categorias_y_corregir_categoria',
      '039_corregir_equipo_en_tics',
      '040_nombres_de_estados',
      '041_panel_de_equipos',
      '042_ficha_del_equipo',
      '043_codigo_tic',
      '044_con_responsable',
      '045_tag_y_correo',
      '046_numero_informe_tecnico',
      '047_actualizaciones',
      '048_presencia_clientes',
      '049_usuarios_solicitantes',
      '050_habilitacion_por_directoria',
      '051_rastreo_y_reemplazo',
      '052_ubicacion_independiente',
      '053_pase_de_reparto',
      '054_reparto_del_equipo_nuevo',
      '055_rotacion_clave_firma',
      '056_cedula_del_tecnico',
      '057_administrador_maestro',
      '058_registro_de_actividad',
      '059_firmas_de_la_orden',
      '060_cedula_en_firmas_de_la_orden',
      '061_encerar_sistema',
      '062_desbloquear_encerado',
      '063_numeracion_por_reparto',
      '064_reservas_por_reparto',
      '065_reserva_con_siglas',
      '066_actividad_con_identidad',
      '067_prioridad',
      '068_ubicacion_ninguna',
      '069_categorias_por_tipo_de_problema',
      '070_eliminar_tecnico',
      '071_parque_por_reparto',
      '072_control_de_pcs',
      '073_eliminar_pc_de_la_lista',
      '074_deshacer_carga',
      '075_pases',
      '076_reparto_de_trabajo',
      '077_quitar_cuenta_del_portal',
      '078_eliminar_equipo',
      '079_datos_de_la_hoja',
      '080_firma_del_informe_tecnico',
      '081_equipos_libres_escalafon',
      '082_datos_fijos_del_informe',
      '083_registro_de_informes',
      '084_siglas_informe_por_reparto',
      '085_carga_inteligente_parque'
    ])
  })

  it('012, 038 y 069: solo las cinco por tipo de problema están activas, con su alcance; las viejas siguen para los tickets antiguos', async () => {
    const { activas } = await uno<{ activas: string[] }>(
      'SELECT array_agg(nombre ORDER BY id) AS activas FROM categorias WHERE activa'
    )
    expect(activas).toEqual([
      'Equipos de Cómputo',
      'Impresoras y Escáneres',
      'Red y Conectividad',
      'Software y Sistemas',
      'Otros'
    ])
    const { total } = await uno<{ total: number }>(
      `SELECT count(*)::int AS total FROM categorias
       WHERE NOT activa AND nombre IN ('Hardware', 'Mantenimiento')`
    )
    expect(total).toBe(2)
  })

  it('el ticket nace PENDIENTE aunque la app mande otro estado, y queda en el historial', async () => {
    const { id } = await uno<{ id: number }>(
      `INSERT INTO tickets (cedula, telefono, descripcion, pc_registro, estado_id)
       VALUES ($1, '0991234567', 'Prueba', 'PC-PRUEBA', 5) RETURNING id`,
      [cedulaConTelefono]
    )
    expect(await estado(id)).toBe(1)
    const historial = await uno<{ nota: string; pc: string }>(
      'SELECT nota, pc FROM ticket_historial WHERE ticket_id = $1',
      [id]
    )
    expect(historial).toEqual({ nota: 'Alta del ticket', pc: 'PC-PRUEBA' })
  })

  it('en Altas la categoría no se pide (002)', async () => {
    const id = await nuevoTicket()
    const fila = await uno<{ categoria_id: number | null }>(
      'SELECT categoria_id FROM tickets WHERE id = $1',
      [id]
    )
    expect(fila.categoria_id).toBeNull()
  })

  it('rechaza teléfono inválido, descripción vacía y categoría inexistente', async () => {
    const insertar = `INSERT INTO tickets (cedula, telefono, categoria_id, descripcion, pc_registro)
                      VALUES ($1, $2, $3, $4, 'PC')`
    await debeFallar(insertar, [cedulaConTelefono, '12345', 1, 'x'], /tickets_telefono_check/)
    await debeFallar(
      insertar,
      [cedulaConTelefono, '0991234567', 1, '  '],
      /tickets_descripcion_check/
    )
    await debeFallar(insertar, [cedulaConTelefono, '0991234567', 999, 'x'], /categoria_id/)
  })

  it('guarda el teléfono en el escalafón solo si no tenía uno válido', async () => {
    const antes = await uno<{ telefono: string }>(
      'SELECT telefono FROM personal WHERE cedula = $1',
      [cedulaConTelefono]
    )
    await nuevoTicket(cedulaSinTelefono)
    await nuevoTicket(cedulaConTelefono)
    const sinTelefono = await uno<{ telefono: string }>(
      'SELECT telefono FROM personal WHERE cedula = $1',
      [cedulaSinTelefono]
    )
    const conTelefono = await uno<{ telefono: string }>(
      'SELECT telefono FROM personal WHERE cedula = $1',
      [cedulaConTelefono]
    )
    expect(sinTelefono.telefono).toBe('0991234567')
    expect(conTelefono.telefono).toBe(antes.telefono)
  })

  it('solo permite los pasos acordados y exige sus datos', async () => {
    const id = await nuevoTicket()
    await debeFallar(
      'UPDATE tickets SET estado_id = 3 WHERE id = $1',
      [id],
      /No se puede pasar de ESPERANDO ATENCIÓN a EN ESPERA/
    )
    await debeFallar('UPDATE tickets SET estado_id = 2 WHERE id = $1', [id], /tecnico_obligatorio/)
    await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [id, tecnico])
    await debeFallar('UPDATE tickets SET estado_id = 3 WHERE id = $1', [id], /espera_con_motivo/)
    await debeFallar(
      `UPDATE tickets SET estado_id = 5, solucion = 'Cambio de cable', categoria_id = 1 WHERE id = $1`,
      [id],
      /solucion_completa/
    )
    // 002: la categoria la elige el tecnico al solucionar y es obligatoria ahi
    await debeFallar(
      `UPDATE tickets SET estado_id = 5, falla_encontrada = 'Cable dañado', solucion = 'Cambio de cable'
       WHERE id = $1`,
      [id],
      /solucion_completa/
    )
    await db.query(
      `UPDATE tickets SET estado_id = 5, categoria_id = 1, falla_encontrada = 'Cable dañado', solucion = 'Cambio de cable'
       WHERE id = $1`,
      [id]
    )
    expect(await estado(id)).toBe(5)
  })

  it('un ticket SOLUCIONADO o ANULADO ya no cambia', async () => {
    const id = await nuevoTicket()
    await db.query(
      `UPDATE tickets SET estado_id = 6, motivo_anulacion = 'Duplicado' WHERE id = $1`,
      [id]
    )
    await debeFallar(
      `UPDATE tickets SET descripcion = 'otra' WHERE id = $1`,
      [id],
      /ya está cerrado \(ANULADO\)/
    )
    await debeFallar(
      'UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1',
      [id, tecnico],
      /No se puede pasar/
    )
  })

  it('dar de baja exige motivo', async () => {
    const id = await nuevoTicket()
    await debeFallar('UPDATE tickets SET estado_id = 6 WHERE id = $1', [id], /baja_con_motivo/)
  })

  it('no deja cambiar la cédula ni la PC de registro', async () => {
    const id = await nuevoTicket()
    await debeFallar(
      'UPDATE tickets SET cedula = $2 WHERE id = $1',
      [id, cedulaSinTelefono],
      /No se puede cambiar/
    )
    await debeFallar(
      `UPDATE tickets SET pc_registro = 'OTRA' WHERE id = $1`,
      [id],
      /No se puede cambiar/
    )
  })

  // Desde la 029, EN ESPERA ya no se archiva por los 7 dias del equipo (ver las pruebas de la 029)
  it('en proceso, archivado al vencer el plazo, equipo devuelto y reabrir', async () => {
    const id = await nuevoTicket()
    await db.query(
      `UPDATE tickets SET equipo_tipo = 'Laptop', equipo_recibido_en = now() WHERE id = $1`,
      [id]
    )
    await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [id, tecnico])

    // Antes del plazo no se puede archivar
    await debeFallar(
      'UPDATE tickets SET estado_id = 4 WHERE id = $1',
      [id],
      /todavía no cumple 7 días en TICs/
    )
    expect(await uno<{ n: number }>('SELECT archivar_vencidos() AS n')).toEqual({ n: 0 })

    // Con plazo 0 vence de inmediato; se puede llamar varias veces sin dano
    await db.query(`UPDATE configuracion SET valor = '0' WHERE clave = 'dias_espera'`)
    expect(await uno<{ n: number }>('SELECT archivar_vencidos() AS n')).toEqual({ n: 1 })
    expect(await uno<{ n: number }>('SELECT archivar_vencidos() AS n')).toEqual({ n: 0 })
    expect(await estado(id)).toBe(4)

    const fechas = await uno<{ igual: boolean }>(
      `SELECT t.archivado_en = t.equipo_recibido_en AND h.fecha = t.archivado_en AS igual
       FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id AND h.estado_nuevo = 4
       WHERE t.id = $1`,
      [id]
    )
    expect(fechas.igual).toBe(true)

    // 008: sin motivo no se puede marcar devuelto; con motivo, queda en el historial
    for (const motivo of [null, '   ']) {
      await debeFallar(
        'UPDATE tickets SET equipo_devuelto_en = now(), motivo_devolucion = $2 WHERE id = $1',
        [id, motivo],
        /motivo_devolucion_obligatorio/
      )
    }
    await db.query(
      `UPDATE tickets SET equipo_devuelto_en = now(), motivo_devolucion = 'No tiene solución'
       WHERE id = $1`,
      [id]
    )
    const devuelto = await uno<{ nota: string }>(
      `SELECT nota FROM ticket_historial WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1`,
      [id]
    )
    expect(devuelto.nota).toBe('Equipo devuelto: No tiene solución')

    // 011: el equipo ya se devolvio, asi que para reabrir la persona tiene que traerlo de nuevo
    await debeFallar(
      'UPDATE tickets SET estado_id = 2 WHERE id = $1',
      [id],
      /la persona debe traerlo de nuevo/
    )
    await db.query(
      `UPDATE tickets SET estado_id = 2, equipo_entregado_por = ' sgos pérez juan ',
                          equipo_marca_modelo = 'HP ProDesk 400 G6'
       WHERE id = $1`,
      [id]
    )
    const reabierto = await uno<{
      estado_id: number
      recibido_ahora: boolean
      devuelto: string | null
      motivo: string | null
      entrego: string
      nota: string
    }>(
      `SELECT t.estado_id, t.equipo_recibido_en = now() AS recibido_ahora,
              t.equipo_devuelto_en AS devuelto, t.motivo_devolucion AS motivo,
              t.equipo_entregado_por AS entrego, h.nota
       FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id
       WHERE t.id = $1 ORDER BY h.id DESC LIMIT 1`,
      [id]
    )
    expect(reabierto).toEqual({
      estado_id: 2,
      recibido_ahora: true,
      devuelto: null,
      motivo: null,
      entrego: 'SGOS PÉREZ JUAN',
      nota: 'Reabierto: SGOS PÉREZ JUAN trajo de nuevo el equipo, el plazo empieza de nuevo'
    })
    await db.query(`UPDATE configuracion SET valor = '7' WHERE clave = 'dias_espera'`)
  })

  describe('005: el plazo corre desde que TICs recibe el equipo', () => {
    it('se archiva desde EN PROCESO si el equipo cumplió el plazo sin solución', async () => {
      const id = await nuevoTicket()
      await db.query(
        'UPDATE tickets SET estado_id = 2, tecnico_id = $2, equipo_recibido_en = now() WHERE id = $1',
        [id, tecnico]
      )
      await db.query(`UPDATE configuracion SET valor = '0' WHERE clave = 'dias_espera'`)
      // Puede archivar tambien otros tickets de pruebas anteriores que tienen el equipo en TICs
      const { n } = await uno<{ n: number }>('SELECT archivar_vencidos() AS n')
      expect(n).toBeGreaterThanOrEqual(1)
      expect(await estado(id)).toBe(4)
      await db.query(`UPDATE configuracion SET valor = '7' WHERE clave = 'dias_espera'`)
    })

    it('sin equipo en TICs no hay plazo: no se archiva', async () => {
      const id = await nuevoTicket()
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        id,
        tecnico
      ])
      await db.query(`UPDATE configuracion SET valor = '0' WHERE clave = 'dias_espera'`)
      expect(await uno<{ n: number }>('SELECT archivar_vencidos() AS n')).toEqual({ n: 0 })
      expect(await estado(id)).toBe(2)
      await debeFallar(
        'UPDATE tickets SET estado_id = 4 WHERE id = $1',
        [id],
        /Solo se archiva un ticket con el equipo en TICs/
      )
      await db.query(`UPDATE configuracion SET valor = '7' WHERE clave = 'dias_espera'`)
    })

    it('la espera por repuesto no reinicia ni detiene el reloj', async () => {
      const id = await nuevoTicket()
      await db.query(
        'UPDATE tickets SET estado_id = 2, tecnico_id = $2, equipo_recibido_en = now() WHERE id = $1',
        [id, tecnico]
      )
      const antes = await uno<{ r: string }>(
        'SELECT equipo_recibido_en::text AS r FROM tickets WHERE id = $1',
        [id]
      )
      await db.query(
        `UPDATE tickets SET estado_id = 3, motivo_espera = 'Falta repuesto' WHERE id = $1`,
        [id]
      )
      await db.query('UPDATE tickets SET estado_id = 2 WHERE id = $1', [id])
      const despues = await uno<{ r: string }>(
        'SELECT equipo_recibido_en::text AS r FROM tickets WHERE id = $1',
        [id]
      )
      expect(despues.r).toBe(antes.r)
    })
  })

  describe('007: imágenes en la base', () => {
    const guardar = 'INSERT INTO imagenes (clave, descripcion, tipo, datos) VALUES ($1, $2, $3, $4)'

    it('guarda un SVG y un PNG reales con su huella SHA-256', async () => {
      const sello = readFileSync(join(raiz, 'src', 'renderer', 'src', 'assets', 'ondas-menu.svg'))
      const icono = readFileSync(join(raiz, 'resources', 'icon.png'))
      await db.query(guardar, ['sello_prueba', 'Sello', 'image/svg+xml', sello])
      await db.query(guardar, ['icono_prueba', 'Icono', 'image/png', icono])
      const fila = await uno<{ tamano: number; sha256: string }>(
        `SELECT tamano, sha256 FROM imagenes WHERE clave = 'icono_prueba'`
      )
      expect(fila.tamano).toBe(icono.length)
      expect(fila.sha256).toMatch(/^[0-9a-f]{64}$/)
    })

    it('rechaza un archivo que dice ser PNG y no lo es', async () => {
      await debeFallar(
        guardar,
        ['falso', 'Falso', 'image/png', Buffer.from('no soy un png')],
        /no es un PNG válido/
      )
    })

    it('rechaza un SVG con código', async () => {
      for (const svg of [
        '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>',
        '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>',
        '<svg xmlns="http://www.w3.org/2000/svg"><image href="https://x.com/a.png"/></svg>'
      ]) {
        await debeFallar(
          guardar,
          ['malo', 'Malo', 'image/svg+xml', Buffer.from(svg)],
          /trae código/
        )
      }
    })
  })

  describe('006: el equipo se recibe en Altas', () => {
    it('al registrar con el equipo en TICs empieza el plazo y queda en el historial', async () => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'No enciende', 'PC-1', true,
                                        'El solicitante', 'HP ProDesk 400 G6')`,
        [n, cedulaConTelefono]
      )
      const fila = await uno<{ recibido: boolean; nota: string }>(
        `SELECT t.equipo_recibido_en IS NOT NULL AS recibido, h.nota
         FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id WHERE t.id = $1`,
        [n]
      )
      expect(fila).toEqual({ recibido: true, nota: 'Alta del ticket con el equipo en TICs' })
    })

    it('si nadie lo tomó y se cumple el plazo, se archiva igual (sin técnico)', async () => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'No imprime', 'PC-1', true,
                                        'El solicitante', 'Epson L3250')`,
        [n, cedulaConTelefono]
      )
      await db.query(`UPDATE configuracion SET valor = '0' WHERE clave = 'dias_espera'`)
      await uno('SELECT archivar_vencidos()')
      expect(await estado(n)).toBe(4)
      await db.query(`UPDATE configuracion SET valor = '7' WHERE clave = 'dias_espera'`)
    })

    it('registrar sin indicar el equipo sigue funcionando (sin plazo)', async () => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Clave de correo', 'PC-1')`,
        [n, cedulaConTelefono]
      )
      const fila = await uno<{ recibido: boolean }>(
        'SELECT equipo_recibido_en IS NOT NULL AS recibido FROM tickets WHERE id = $1',
        [n]
      )
      expect(fila.recibido).toBe(false)
    })
  })

  describe('011: reabrir con el equipo todavía en TICs', () => {
    // Ticket registrado con el equipo y archivado por plazo, sin que nadie lo tomara
    async function archivadoSinTecnico(): Promise<number> {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'No enciende', 'PC-1', true,
                                        'El solicitante', 'HP ProDesk 400 G6')`,
        [n, cedulaConTelefono]
      )
      await db.query(`UPDATE configuracion SET valor = '0' WHERE clave = 'dias_espera'`)
      await uno('SELECT archivar_vencidos()')
      await db.query(`UPDATE configuracion SET valor = '7' WHERE clave = 'dias_espera'`)
      expect(await estado(n)).toBe(4)
      return n
    }

    it('el plazo empieza de nuevo solo, sin pedir datos del equipo', async () => {
      const n = await archivadoSinTecnico()
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        n,
        tecnico
      ])
      const fila = await uno<{ recibido_ahora: boolean; nota: string }>(
        `SELECT t.equipo_recibido_en = now() AS recibido_ahora, h.nota
         FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id
         WHERE t.id = $1 ORDER BY h.id DESC LIMIT 1`,
        [n]
      )
      expect(fila).toEqual({
        recibido_ahora: true,
        nota: 'Reabierto: el equipo seguía en TICs, el plazo empieza de nuevo'
      })
    })

    it('si se archivó sin técnico, para reabrir hay que elegir uno', async () => {
      const n = await archivadoSinTecnico()
      await debeFallar('UPDATE tickets SET estado_id = 2 WHERE id = $1', [n], /tecnico_obligatorio/)
    })
  })

  describe('010: quién deja el equipo y el modelo', () => {
    it('con el equipo en TICs guarda quién lo deja (en mayúsculas) y el modelo', async () => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'No enciende', 'PC-1', true,
                                        '  sgos pérez juan ', ' Lenovo ThinkCentre M70 ')`,
        [n, cedulaConTelefono]
      )
      const fila = await uno<{ equipo_entregado_por: string; equipo_marca_modelo: string }>(
        'SELECT equipo_entregado_por, equipo_marca_modelo FROM tickets WHERE id = $1',
        [n]
      )
      expect(fila).toEqual({
        equipo_entregado_por: 'SGOS PÉREZ JUAN',
        equipo_marca_modelo: 'Lenovo ThinkCentre M70'
      })
    })

    it('con el equipo en TICs no deja registrar sin quién lo deja o sin el modelo', async () => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      const sql = `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'X', 'PC-1', true, $3, $4)`
      await debeFallar(sql, [n, cedulaConTelefono, ' ', 'HP'], /quién deja el equipo/)
      await debeFallar(sql, [n, cedulaConTelefono, 'JUAN', null], /modelo del equipo/)
    })

    it('sin el equipo en TICs no guarda esos datos aunque lleguen', async () => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Clave', 'PC-1', false, 'JUAN', 'HP')`,
        [n, cedulaConTelefono]
      )
      const fila = await uno<{ vacio: boolean }>(
        `SELECT equipo_entregado_por IS NULL AND equipo_marca_modelo IS NULL AS vacio
         FROM tickets WHERE id = $1`,
        [n]
      )
      expect(fila.vacio).toBe(true)
    })
  })

  it('no deja marcar devuelto un equipo que no se recibió', async () => {
    const id = await nuevoTicket()
    await debeFallar(
      'UPDATE tickets SET equipo_devuelto_en = now() WHERE id = $1',
      [id],
      /devolucion_de_equipo_recibido/
    )
  })

  describe('013: al solucionar se entrega el equipo', () => {
    const enProceso = async (conEquipo = true): Promise<number> => {
      const id = await nuevoTicket()
      if (conEquipo) {
        await db.query('UPDATE tickets SET equipo_recibido_en = now() WHERE id = $1', [id])
      }
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        id,
        tecnico
      ])
      return id
    }
    const solucionar = `UPDATE tickets SET estado_id = 5, categoria_id = 1, falla_encontrada = 'Cable dañado',
       solucion = 'Cambio de cable', equipo_retirado_por = $2 WHERE id = $1`

    it('con el equipo en TICs exige quién se lo lleva, lo guarda en mayúsculas y queda en el historial', async () => {
      const id = await enProceso()
      for (const nombre of [null, '   ']) {
        await debeFallar(solucionar, [id, nombre], /Anote quién se lleva el equipo/)
      }
      await db.query(solucionar, [id, '  sgos. pérez juan '])
      const fila = await uno<{ estado_id: number; entregado: boolean; retirado: string }>(
        `SELECT estado_id, equipo_devuelto_en IS NOT NULL AS entregado,
                equipo_retirado_por AS retirado
         FROM tickets WHERE id = $1`,
        [id]
      )
      expect(fila).toEqual({ estado_id: 5, entregado: true, retirado: 'SGOS. PÉREZ JUAN' })
      const nota = await uno<{ nota: string }>(
        'SELECT nota FROM ticket_historial WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1',
        [id]
      )
      expect(nota.nota).toBe('Cambio de cable · Equipo entregado a SGOS. PÉREZ JUAN')
    })

    it('sin equipo en TICs se soluciona sin entrega', async () => {
      const id = await enProceso(false)
      await db.query(solucionar, [id, null])
      const fila = await uno<{ estado_id: number; entregado: boolean }>(
        'SELECT estado_id, equipo_devuelto_en IS NOT NULL AS entregado FROM tickets WHERE id = $1',
        [id]
      )
      expect(fila).toEqual({ estado_id: 5, entregado: false })
    })

    it('después de solucionar ya no se cambia la entrega', async () => {
      const id = await enProceso()
      await db.query(solucionar, [id, 'JUAN'])
      await debeFallar(
        `UPDATE tickets SET equipo_retirado_por = 'OTRA PERSONA' WHERE id = $1`,
        [id],
        /ya está cerrado \(SOLUCIONADO\)/
      )
    })
  })

  describe('014: Modificación corrige el trabajo realizado y reactiva', () => {
    // Ticket solucionado, con o sin el equipo (con equipo, se lo llevo JUAN al solucionar)
    const solucionado = async (conEquipo: boolean): Promise<number> => {
      const id = await nuevoTicket()
      if (conEquipo) {
        await db.query('UPDATE tickets SET equipo_recibido_en = now() WHERE id = $1', [id])
      }
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        id,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET estado_id = 5, categoria_id = 1, falla_encontrada = 'Cable dañado',
                            solucion = 'Cambio de cable', equipo_retirado_por = $2
         WHERE id = $1`,
        [id, conEquipo ? 'JUAN' : null]
      )
      return id
    }
    const ultimaNota = async (id: number): Promise<string> =>
      (
        await uno<{ nota: string }>(
          'SELECT nota FROM ticket_historial WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1',
          [id]
        )
      ).nota

    it('corrige el trabajo realizado de un solucionado y queda el antes y el después', async () => {
      const id = await solucionado(false)
      await db.query(
        `UPDATE tickets SET solucion = '  Se cambió el cable de poder  ' WHERE id = $1`,
        [id]
      )
      const fila = await uno<{
        estado_id: number
        solucion: string
        nota: string
        cambios: Record<string, { antes: string; despues: string }>
      }>(
        `SELECT t.estado_id, t.solucion, h.nota, h.cambios
         FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id
         WHERE t.id = $1 ORDER BY h.id DESC LIMIT 1`,
        [id]
      )
      expect(fila.estado_id).toBe(5)
      expect(fila.solucion).toBe('Se cambió el cable de poder')
      expect(fila.nota).toBe('Trabajo realizado corregido')
      expect(fila.cambios.solucion).toEqual({
        antes: 'Cambio de cable',
        despues: 'Se cambió el cable de poder'
      })
    })

    it('de un solucionado no se corrige nada más, ni el trabajo puede quedar vacío', async () => {
      const id = await solucionado(false)
      await debeFallar(
        `UPDATE tickets SET solucion = '  ' WHERE id = $1`,
        [id],
        /no puede quedar vacío/
      )
      await debeFallar(
        `UPDATE tickets SET falla_encontrada = 'Otra' WHERE id = $1`,
        [id],
        /ya está cerrado \(SOLUCIONADO\)/
      )
      await debeFallar(
        `UPDATE tickets SET solucion = 'Otra', descripcion = 'Otra' WHERE id = $1`,
        [id],
        /ya está cerrado \(SOLUCIONADO\)/
      )
    })

    it('reactivar un solucionado exige el motivo y borra la solución para escribirla de nuevo', async () => {
      const id = await solucionado(false)
      await debeFallar(
        `UPDATE tickets SET estado_id = 2, motivo_reactivacion = ' ' WHERE id = $1`,
        [id],
        /por qué se reactiva/
      )
      await db.query(
        `UPDATE tickets SET estado_id = 2, motivo_reactivacion = 'Volvió a fallar' WHERE id = $1`,
        [id]
      )
      const fila = await uno<{ estado_id: number; vacio: boolean }>(
        `SELECT estado_id,
                categoria_id IS NULL AND falla_encontrada IS NULL AND solucion IS NULL AS vacio
         FROM tickets WHERE id = $1`,
        [id]
      )
      expect(fila).toEqual({ estado_id: 2, vacio: true })
      expect(await ultimaNota(id)).toBe('Reactivado: Volvió a fallar')
    })

    it('reactivar un solucionado cuyo equipo ya se entregó exige quién lo trae y el modelo', async () => {
      const id = await solucionado(true)
      await debeFallar(
        `UPDATE tickets SET estado_id = 2, motivo_reactivacion = 'Volvió a fallar' WHERE id = $1`,
        [id],
        /la persona debe traerlo de nuevo/
      )
      await db.query(
        `UPDATE tickets SET estado_id = 2, motivo_reactivacion = 'Volvió a fallar',
                            equipo_entregado_por = 'pedro', equipo_marca_modelo = 'HP 400'
         WHERE id = $1`,
        [id]
      )
      const fila = await uno<{
        recibido_ahora: boolean
        devuelto: string | null
        retirado: string | null
      }>(
        `SELECT equipo_recibido_en = now() AS recibido_ahora, equipo_devuelto_en AS devuelto,
                equipo_retirado_por AS retirado
         FROM tickets WHERE id = $1`,
        [id]
      )
      expect(fila).toEqual({ recibido_ahora: true, devuelto: null, retirado: null })
      expect(await ultimaNota(id)).toBe(
        'Reactivado: Volvió a fallar · PEDRO trajo de nuevo el equipo, el plazo empieza de nuevo'
      )
    })

    it('un anulado no se reactiva', async () => {
      const id = await nuevoTicket()
      await db.query(
        `UPDATE tickets SET estado_id = 6, motivo_anulacion = 'Duplicado' WHERE id = $1`,
        [id]
      )
      await debeFallar(
        `UPDATE tickets SET estado_id = 2, tecnico_id = $2, motivo_reactivacion = 'Error' WHERE id = $1`,
        [id, tecnico],
        /No se puede pasar de ANULADO a SIENDO ATENDIDO/
      )
    })
  })

  it('una corrección de datos queda en el historial con el antes y el después', async () => {
    const id = await nuevoTicket()
    await db.query(`UPDATE tickets SET descripcion = 'No enciende la pantalla' WHERE id = $1`, [id])
    const fila = await uno<{
      nota: string
      cambios: Record<string, { antes: string; despues: string }>
    }>(`SELECT nota, cambios FROM ticket_historial WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1`, [
      id
    ])
    expect(fila.nota).toBe('Corrección de datos')
    expect(fila.cambios.descripcion).toEqual({
      antes: 'No enciende',
      despues: 'No enciende la pantalla'
    })
  })

  it('el usuario de la app no puede borrar, ni escribir el historial, ni ver datos de más', async () => {
    const id = await nuevoTicket()
    await db.query(`GRANT USAGE ON SCHEMA verif_migraciones TO helpdesk_app`)
    await db.query(`GRANT SELECT, INSERT, UPDATE ON tickets TO helpdesk_app`)
    await db.query(
      `GRANT SELECT ON ticket_historial, estados, transiciones, configuracion, categorias, tecnicos TO helpdesk_app`
    )
    await db.query('SAVEPOINT rol')
    await db.query('SET LOCAL ROLE helpdesk_app')
    await debeFallar(
      'DELETE FROM tickets WHERE id = $1',
      [id],
      /permiso denegado|permission denied/
    )
    await debeFallar(
      `INSERT INTO ticket_historial (ticket_id, estado_nuevo) VALUES ($1, 5)`,
      [id],
      /permiso denegado|permission denied/
    )
    await debeFallar('SELECT sexo FROM personal LIMIT 1', [], /permiso denegado|permission denied/)
    // Lo que si puede: actualizar un ticket (y la base escribe el historial por el)
    await db.query(`UPDATE tickets SET descripcion = 'Corregida' WHERE id = $1`, [id])
    await db.query('ROLLBACK TO SAVEPOINT rol')
  })

  describe('003: número reservado desde el principio', () => {
    const reservar = async (pc = 'PC-1'): Promise<number> =>
      (
        await uno<{ n: number }>(
          'SELECT reservar_numero_ticket($1, (SELECT min(id) FROM repartos)) AS n',
          [pc]
        )
      ).n

    const registrar = (numero: number): Promise<{ numero: number; creado: Date }> =>
      uno(`SELECT * FROM registrar_ticket($1, $2, '0991234567', 'No imprime', 'PC-1')`, [
        numero,
        cedulaConTelefono
      ])

    it('dos PCs que generan a la vez reciben números distintos y seguidos', async () => {
      const a = await reservar('PC-1')
      const b = await reservar('PC-2')
      expect(b).toBe(a + 1)
    })

    it('el ticket se registra con el número que se mostró', async () => {
      const numero = await reservar()
      const fila = await registrar(numero)
      expect(fila.numero).toBe(numero)
      expect(await estado(numero)).toBe(1)
      const reserva = await uno<{ usado: boolean }>(
        'SELECT usado FROM ticket_reservas WHERE numero = $1',
        [numero]
      )
      expect(reserva.usado).toBe(true)
    })

    it('un número no se puede usar dos veces, ni uno que no se reservó', async () => {
      const numero = await reservar()
      await registrar(numero)
      await debeFallar(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Otra', 'PC-1')`,
        [numero, cedulaConTelefono],
        /no está reservado o ya se usó/
      )
      await debeFallar(
        `SELECT * FROM registrar_ticket(999999, $1, '0991234567', 'Otra', 'PC-1')`,
        [cedulaConTelefono],
        /no está reservado o ya se usó/
      )
    })

    it('si se cancela, el número se salta y queda constancia', async () => {
      const cancelado = await reservar()
      const siguiente = await reservar()
      await registrar(siguiente)
      const saltado = await uno<{ usado: boolean; ticket: number | null }>(
        `SELECT r.usado, t.id AS ticket FROM ticket_reservas r
         LEFT JOIN tickets t ON t.id = r.numero WHERE r.numero = $1`,
        [cancelado]
      )
      expect(saltado).toEqual({ usado: false, ticket: null })
    })

    it('la app registra solo con un número reservado: no puede insertar directo', async () => {
      await db.query(`GRANT SELECT, UPDATE ON tickets TO helpdesk_app`)
      await db.query(`REVOKE INSERT ON tickets FROM helpdesk_app`)
      await db.query(`GRANT SELECT ON ticket_reservas TO helpdesk_app`)
      // Desde la 063 la funcion ya no es publica: la app la usa con el permiso de usuario_app.sql
      await db.query(`GRANT EXECUTE ON FUNCTION reservar_numero_ticket(TEXT, INT) TO helpdesk_app`)
      await db.query('SAVEPOINT rol')
      await db.query('SET LOCAL ROLE helpdesk_app')
      await debeFallar(
        `INSERT INTO tickets (cedula, telefono, descripcion, pc_registro)
         VALUES ($1, '0991234567', 'x', 'PC')`,
        [cedulaConTelefono],
        /permiso denegado|permission denied/
      )
      const numero = await reservar()
      const fila = await registrar(numero)
      expect(fila.numero).toBe(numero)
      await db.query('ROLLBACK TO SAVEPOINT rol')
    })
  })

  describe('004: agregar técnico sin duplicar', () => {
    const agregar = async (nombres: string): Promise<number> =>
      (await uno<{ id: number }>('SELECT agregar_tecnico($1) AS id', [nombres])).id

    it('guarda en mayúsculas y sin espacios de más', async () => {
      const id = await agregar('  juan   pérez  ')
      const fila = await uno<{ nombres: string }>('SELECT nombres FROM tecnicos WHERE id = $1', [
        id
      ])
      expect(fila.nombres).toBe('JUAN PÉREZ')
    })

    it('el mismo nombre escrito distinto es el mismo técnico', async () => {
      const a = await agregar('Ana Torres')
      const b = await agregar('ANA   TORRES')
      expect(b).toBe(a)
    })

    it('un técnico inactivo vuelve a activarse en vez de duplicarse', async () => {
      const id = await agregar('Luis Mora')
      await db.query('UPDATE tecnicos SET activo = false WHERE id = $1', [id])
      expect(await agregar('luis mora')).toBe(id)
      const fila = await uno<{ activo: boolean }>('SELECT activo FROM tecnicos WHERE id = $1', [id])
      expect(fila.activo).toBe(true)
    })

    it('no acepta un nombre vacío o muy corto', async () => {
      await debeFallar('SELECT agregar_tecnico($1)', ['  '], /al menos 3 letras/)
      await debeFallar('SELECT agregar_tecnico($1)', ['ab'], /al menos 3 letras/)
    })
  })

  describe('009: corregir grado, reparto y teléfono desde Altas', () => {
    const actual = (
      cedula: string
    ): Promise<{ grado_id: number; reparto_id: number; telefono: string }> =>
      uno('SELECT grado_id, reparto_id, telefono FROM personal WHERE cedula = $1', [cedula])

    const otroReparto = async (repartoId: number): Promise<number> =>
      (await uno<{ id: number }>('SELECT id FROM repartos WHERE id <> $1 LIMIT 1', [repartoId])).id

    it('si cambió de reparto, se actualiza el escalafón y queda en el historial con el ticket', async () => {
      const antes = await actual(cedulaConTelefono)
      const nuevo = await otroReparto(antes.reparto_id)
      const id = await nuevoTicket()
      const { n } = await uno<{ n: number }>(
        `SELECT actualizar_personal($1, $2, $3, $4, 'PC-1', $5) AS n`,
        [cedulaConTelefono, antes.grado_id, nuevo, antes.telefono, id]
      )
      expect(n).toBe(1)
      expect((await actual(cedulaConTelefono)).reparto_id).toBe(nuevo)
      const fila = await uno<{
        dato: string
        nombres_bien: boolean
        ticket_id: number
        pc: string
      }>(
        `SELECT h.dato, h.antes = a.nombre AND h.despues = d.nombre AS nombres_bien, h.ticket_id, h.pc
         FROM personal_historial h, repartos a, repartos d
         WHERE h.cedula = $1 AND a.id = $2 AND d.id = $3
         ORDER BY h.id DESC LIMIT 1`,
        [cedulaConTelefono, antes.reparto_id, nuevo]
      )
      expect(fila).toEqual({ dato: 'reparto', nombres_bien: true, ticket_id: id, pc: 'PC-1' })
    })

    it('068: con 0 deja vacias la directoria, la seccion y la subseccion ("Ninguna"); con NULL las deja como estaban', async () => {
      const antes = await actual(cedulaConTelefono)
      const sec = await uno<{ id: number; directoria_id: number }>(
        'SELECT id, directoria_id FROM secciones LIMIT 1'
      )
      await uno(`SELECT actualizar_personal($1, $2, $3, $4, 'PC-1', NULL, $5, $6) AS n`, [
        cedulaConTelefono,
        antes.grado_id,
        antes.reparto_id,
        antes.telefono,
        sec.directoria_id,
        sec.id
      ])
      const ubicacion = (): Promise<{ directoria_id: number | null; seccion_id: number | null }> =>
        uno('SELECT directoria_id, seccion_id FROM personal WHERE cedula = $1', [cedulaConTelefono])
      // NULL: se queda como estaba
      await uno(`SELECT actualizar_personal($1, $2, $3, $4, 'PC-1') AS n`, [
        cedulaConTelefono,
        antes.grado_id,
        antes.reparto_id,
        antes.telefono
      ])
      expect(await ubicacion()).toEqual({ directoria_id: sec.directoria_id, seccion_id: sec.id })
      // 0 en la seccion: solo la seccion queda vacia
      await uno(`SELECT actualizar_personal($1, $2, $3, $4, 'PC-1', NULL, NULL, 0) AS n`, [
        cedulaConTelefono,
        antes.grado_id,
        antes.reparto_id,
        antes.telefono
      ])
      expect(await ubicacion()).toEqual({ directoria_id: sec.directoria_id, seccion_id: null })
      // 0 en la directoria: queda vacia y se anota en el historial
      const { n } = await uno<{ n: number }>(
        `SELECT actualizar_personal($1, $2, $3, $4, 'PC-1', NULL, 0, 0, 0) AS n`,
        [cedulaConTelefono, antes.grado_id, antes.reparto_id, antes.telefono]
      )
      expect(n).toBe(1)
      expect(await ubicacion()).toEqual({ directoria_id: null, seccion_id: null })
      const fila = await uno<{ dato: string; despues: string | null }>(
        `SELECT dato, despues FROM personal_historial WHERE cedula = $1 ORDER BY id DESC LIMIT 1`,
        [cedulaConTelefono]
      )
      expect(fila).toEqual({ dato: 'directoria', despues: null })
    })

    it('si no cambió nada, no escribe nada', async () => {
      const antes = await actual(cedulaConTelefono)
      const { total } = await uno<{ total: number }>(
        'SELECT count(*)::int AS total FROM personal_historial'
      )
      const { n } = await uno<{ n: number }>(
        `SELECT actualizar_personal($1, $2, $3, $4, 'PC-1') AS n`,
        [cedulaConTelefono, antes.grado_id, antes.reparto_id, antes.telefono]
      )
      expect(n).toBe(0)
      expect(
        await uno<{ total: number }>('SELECT count(*)::int AS total FROM personal_historial')
      ).toEqual({ total })
    })

    it('cambia grado y teléfono a la vez y anota cada uno', async () => {
      const antes = await actual(cedulaConTelefono)
      const grado = (
        await uno<{ id: number }>('SELECT id FROM grados WHERE id <> $1 LIMIT 1', [antes.grado_id])
      ).id
      const { n } = await uno<{ n: number }>(
        `SELECT actualizar_personal($1, $2, $3, '0987654321', 'PC-1') AS n`,
        [cedulaConTelefono, grado, antes.reparto_id]
      )
      expect(n).toBe(2)
      expect(await actual(cedulaConTelefono)).toEqual({
        grado_id: grado,
        reparto_id: antes.reparto_id,
        telefono: '0987654321'
      })
    })

    it('rechaza un teléfono inválido, un reparto o grado que no existe y una cédula que no consta', async () => {
      const antes = await actual(cedulaConTelefono)
      const llamar = `SELECT actualizar_personal($1, $2, $3, $4, 'PC-1')`
      await debeFallar(
        llamar,
        [cedulaConTelefono, antes.grado_id, antes.reparto_id, '12345'],
        /no es válido/
      )
      await debeFallar(
        llamar,
        [cedulaConTelefono, antes.grado_id, 999999, antes.telefono],
        /reparto elegido no existe/
      )
      await debeFallar(
        llamar,
        [cedulaConTelefono, 999999, antes.reparto_id, antes.telefono],
        /grado elegido no existe/
      )
      await debeFallar(
        llamar,
        ['0000000000', antes.grado_id, antes.reparto_id, antes.telefono],
        /no consta en el escalafón/
      )
    })

    it('el usuario de la app no puede cambiar el escalafón directo, solo con la función', async () => {
      const antes = await actual(cedulaConTelefono)
      const nuevo = await otroReparto(antes.reparto_id)
      await db.query(`GRANT USAGE ON SCHEMA verif_migraciones TO helpdesk_app`)
      await db.query('SAVEPOINT rol')
      await db.query('SET LOCAL ROLE helpdesk_app')
      await debeFallar(
        'UPDATE personal SET reparto_id = $2 WHERE cedula = $1',
        [cedulaConTelefono, nuevo],
        /permiso denegado|permission denied/
      )
      const { n } = await uno<{ n: number }>(
        `SELECT actualizar_personal($1, $2, $3, $4, 'PC-1') AS n`,
        [cedulaConTelefono, antes.grado_id, nuevo, antes.telefono]
      )
      expect(n).toBe(1)
      await db.query('ROLLBACK TO SAVEPOINT rol')
    })
  })

  describe('017: administradores con clave cifrada', () => {
    const verificar = async (usuario: string, clave: string): Promise<{ id: number | null }> =>
      uno('SELECT id FROM verificar_administrador($1, $2)', [usuario, clave])

    it('guarda la clave cifrada (nunca como texto) y verifica usuario y clave', async () => {
      await db.query(`SELECT guardar_administrador('Admin.Prueba', 'cap. pérez', 'Clave-segura-1')`)
      const { id } = await uno<{ id: number }>(
        `SELECT id FROM administradores WHERE usuario = 'admin.prueba'`
      )
      const fila = await uno<{ usuario: string; nombre: string; cifrada: string }>(
        'SELECT usuario, nombre, clave_cifrada AS cifrada FROM administradores WHERE id = $1',
        [id]
      )
      expect(fila.usuario).toBe('admin.prueba')
      expect(fila.nombre).toBe('CAP. PÉREZ')
      expect(fila.cifrada).not.toContain('Clave-segura-1')
      expect(fila.cifrada).toMatch(/^\$2a\$10\$/)
      expect(await verificar(' ADMIN.PRUEBA ', 'Clave-segura-1')).toEqual({ id })
      expect(await verificar('admin.prueba', 'otra-clave')).toEqual({ id: null })
      await debeFallar(
        'SELECT * FROM verificar_administrador($1, $2)',
        ['nadie', 'x'],
        /incorrectos/
      )
    })

    it('exige una clave de al menos 8 caracteres', async () => {
      await debeFallar(
        `SELECT guardar_administrador('corto', 'X', '1234567')`,
        [],
        /al menos 8 caracteres/
      )
    })

    it('a los 5 intentos fallidos bloquea 5 minutos, y cambiar la clave lo desbloquea', async () => {
      await db.query(`SELECT guardar_administrador('bloqueo', 'X', 'Clave-buena-1')`)
      for (let i = 0; i < 5; i++) await verificar('bloqueo', 'mala')
      await debeFallar(
        'SELECT * FROM verificar_administrador($1, $2)',
        ['bloqueo', 'Clave-buena-1'],
        /Demasiados intentos/
      )
      await db.query(`SELECT guardar_administrador('bloqueo', 'X', 'Clave-nueva-1')`)
      expect((await verificar('bloqueo', 'Clave-nueva-1')).id).not.toBeNull()
    })
  })

  describe('018: clave temporal GENERAL y recuperación con código', () => {
    const verificarTodo = async (
      usuario: string,
      clave: string
    ): Promise<{ id: number | null; clave_temporal: boolean | null }> =>
      uno('SELECT id, clave_temporal FROM verificar_administrador($1, $2)', [usuario, clave])
    const cambiar = async (actual: string, nueva: string): Promise<string | null> =>
      (
        await uno<{ codigo: string | null }>(`SELECT cambiar_clave('general', $1, $2) AS codigo`, [
          actual,
          nueva
        ])
      ).codigo
    const recuperar = async (codigo: string, nueva: string): Promise<string | null> =>
      (
        await uno<{ codigo: string | null }>(
          `SELECT recuperar_clave('general', $1, $2) AS codigo`,
          [codigo, nueva]
        )
      ).codigo

    it('GENERAL entra con la clave GENERAL y se avisa que es temporal', async () => {
      const fila = await verificarTodo('GENERAL', 'GENERAL')
      expect(fila.id).not.toBeNull()
      expect(fila.clave_temporal).toBe(true)
      expect((await verificarTodo('general', 'general')).id).toBeNull()
    })

    it('sin código todavía, recuperar dice que se cambia en la PC servidor', async () => {
      await debeFallar(
        `SELECT recuperar_clave('general', 'AAAA-BBBB-CCCC', 'Clave-nueva-1')`,
        [],
        /todavía no tiene código/
      )
    })

    it('cambiar la clave entrega un código, quita el aviso y exige la clave actual', async () => {
      expect(await cambiar('equivocada', 'Clave-nueva-1')).toBeNull()
      await debeFallar(`SELECT cambiar_clave('general', 'GENERAL', 'corta')`, [], /al menos 8/)
      const codigo = await cambiar('GENERAL', 'Clave-nueva-1')
      expect(codigo).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/)
      const fila = await verificarTodo('general', 'Clave-nueva-1')
      expect(fila.clave_temporal).toBe(false)
      const guardado = await uno<{ cifrado: string }>(
        `SELECT codigo_cifrado AS cifrado FROM administradores WHERE usuario = 'general'`
      )
      expect(guardado.cifrado).not.toContain((codigo as string).replace(/-/g, ''))
    })

    it('el código recupera la clave una sola vez y entrega uno nuevo', async () => {
      // La prueba anterior ya cambio la clave a Clave-nueva-1
      const codigo = (await cambiar('Clave-nueva-1', 'Clave-nueva-2')) as string
      expect(await recuperar('ZZZZ-ZZZZ-ZZZZ', 'Otra-clave-1')).toBeNull()
      // Se acepta escrito en minusculas y sin guiones
      const nuevo = await recuperar(codigo.toLowerCase().replace(/-/g, ''), 'Otra-clave-1')
      expect(nuevo).not.toBeNull()
      expect(nuevo).not.toBe(codigo)
      expect((await verificarTodo('general', 'Otra-clave-1')).id).not.toBeNull()
      expect(await recuperar(codigo, 'Tercera-clave-3')).toBeNull()
    })
  })

  describe('015: directoría y sección del personal', () => {
    const agregarDir = async (nombre: string): Promise<number> =>
      (await uno<{ id: number }>('SELECT agregar_directoria($1) AS id', [nombre])).id
    const agregarSec = async (dir: number, nombre: string): Promise<number> =>
      (await uno<{ id: number }>('SELECT agregar_seccion($1, $2) AS id', [dir, nombre])).id
    const datos = async (): Promise<{ directoria_id: number | null; seccion_id: number | null }> =>
      uno('SELECT directoria_id, seccion_id FROM personal WHERE cedula = $1', [cedulaConTelefono])
    const actualizar = async (dir: number | null, sec: number | null): Promise<number> => {
      const p = await uno<{ grado_id: number; reparto_id: number; telefono: string }>(
        'SELECT grado_id, reparto_id, telefono FROM personal WHERE cedula = $1',
        [cedulaConTelefono]
      )
      return (
        await uno<{ n: number }>(
          `SELECT actualizar_personal($1, $2, $3, $4, 'PC-1', NULL, $5, $6) AS n`,
          [cedulaConTelefono, p.grado_id, p.reparto_id, p.telefono, dir, sec]
        )
      ).n
    }

    it('guarda los nombres en MAYÚSCULAS y no repite uno que ya existe', async () => {
      const id = await agregarDir('  digtic  ')
      expect(await agregarDir('DIGTIC')).toBe(id)
      const fila = await uno<{ nombre: string }>('SELECT nombre FROM directorias WHERE id = $1', [
        id
      ])
      expect(fila.nombre).toBe('DIGTIC')
      const sec = await agregarSec(id, 'red  wifi')
      const s = await uno<{ nombre: string }>('SELECT nombre FROM secciones WHERE id = $1', [sec])
      expect(s.nombre).toBe('RED WIFI')
    })

    it('rechaza nombres con números o de una sola letra', async () => {
      for (const malo of ['DIR 1', 'A', 'DIGTIC2', '']) {
        await debeFallar('SELECT agregar_directoria($1)', [malo], /abreviada/)
      }
      const id = await agregarDir('DIRACE')
      await debeFallar('SELECT agregar_seccion($1, $2)', [id, 'SECCION 3'], /abreviada/)
      await debeFallar('SELECT agregar_seccion($1, $2)', [999999, 'SOPORTE'], /elija la directoría/)
    })

    it('016: máximo 10 caracteres, también si se intenta guardar directo', async () => {
      expect(await agregarDir('ABCDEFGHIJ')).toBeGreaterThan(0)
      await debeFallar('SELECT agregar_directoria($1)', ['ABCDEFGHIJK'], /máximo 10/)
      const id = await agregarDir('DIGTIC')
      await debeFallar('SELECT agregar_seccion($1, $2)', [id, 'SOPORTE TEC'], /máximo 10/)
      await debeFallar(
        `INSERT INTO directorias (nombre) VALUES ('MUY LARGUISIMA')`,
        [],
        /maximo_10/
      )
    })

    it('Actualizar datos guarda la directoría y la sección y las anota en el historial', async () => {
      const dir = await agregarDir('DIGTIC')
      const sec = await agregarSec(dir, 'REDES')
      expect(await actualizar(dir, sec)).toBe(2)
      expect(await datos()).toEqual({ directoria_id: dir, seccion_id: sec })
      const { cuantos } = await uno<{ cuantos: number }>(
        `SELECT count(*)::int AS cuantos FROM personal_historial
         WHERE cedula = $1 AND dato IN ('directoria', 'seccion') AND despues IN ('DIGTIC', 'REDES')`,
        [cedulaConTelefono]
      )
      expect(cuantos).toBe(2)
    })

    it('la sección tiene que ser de la directoría elegida', async () => {
      const dir = await agregarDir('DIGTIC')
      const otra = await agregarDir('DIRACE')
      const secOtra = await agregarSec(otra, 'BODEGA')
      await debeFallar(
        `SELECT actualizar_personal($1, g, r, t, 'PC-1', NULL, $2, $3)
         FROM (SELECT grado_id g, reparto_id r, telefono t FROM personal WHERE cedula = $1) p`,
        [cedulaConTelefono, dir, secOtra],
        /no es de esa directoría/
      )
    })

    it('sin directoría ni sección en la llamada se conservan; otra directoría sin sección la borra', async () => {
      const dir = await agregarDir('DIGTIC')
      const sec = await agregarSec(dir, 'REDES')
      await actualizar(dir, sec)
      expect(await actualizar(null, null)).toBe(0)
      expect(await datos()).toEqual({ directoria_id: dir, seccion_id: sec })
      const otra = await agregarDir('DIRACE')
      expect(await actualizar(otra, null)).toBe(2)
      expect(await datos()).toEqual({ directoria_id: otra, seccion_id: null })
    })

    it('019: renombrar corrige el nombre y no deja repetir uno que ya existe', async () => {
      const mal = await agregarDir('VAMOS')
      await agregarDir('DIRACE')
      await db.query(`SELECT renombrar_directoria($1, 'vamas', 'ADMIN', 'PC-1')`, [mal])
      const fila = await uno<{ nombre: string }>('SELECT nombre FROM directorias WHERE id = $1', [
        mal
      ])
      expect(fila.nombre).toBe('VAMAS')
      await debeFallar(
        `SELECT renombrar_directoria($1, 'DIRACE', 'ADMIN', 'PC-1')`,
        [mal],
        /use "Unir"/
      )
    })

    it('019: unir directorías pasa al personal y sus secciones a la correcta', async () => {
      const bien = await agregarDir('BAMAS')
      const mal = await agregarDir('VAMAS')
      const secBien = await agregarSec(bien, 'REDES')
      const secMal = await agregarSec(mal, 'REDES')
      const otraMal = await agregarSec(mal, 'BODEGA')
      await actualizar(mal, secMal)
      const { n } = await uno<{ n: number }>(
        `SELECT unir_directorias($1, $2, 'ADMIN', 'PC-1') AS n`,
        [mal, bien]
      )
      expect(n).toBeGreaterThanOrEqual(1)
      // La persona quedo en BAMAS / REDES (se junto con la REDES que ya existia)
      expect(await datos()).toEqual({ directoria_id: bien, seccion_id: secBien })
      // VAMAS ya no existe; su seccion BODEGA paso a BAMAS
      const quedan = await uno<{ vamas: number; bodega: number }>(
        `SELECT (SELECT count(*)::int FROM directorias WHERE id = $1) AS vamas,
                (SELECT count(*)::int FROM secciones WHERE directoria_id = $2 AND nombre = 'BODEGA') AS bodega`,
        [mal, bien]
      )
      expect(quedan).toEqual({ vamas: 0, bodega: 1 })
      expect(otraMal).toBeGreaterThan(0)
      const registro = await uno<{ accion: string; antes: string; despues: string }>(
        `SELECT accion, antes, despues FROM catalogo_historial ORDER BY id DESC LIMIT 1`
      )
      expect(registro).toEqual({ accion: 'unir', antes: 'VAMAS', despues: 'BAMAS' })
    })

    it('019: unir secciones solo dentro de la misma directoría', async () => {
      const dir = await agregarDir('DIGTIC')
      const bien = await agregarSec(dir, 'SOPORTE')
      const mal = await agregarSec(dir, 'SOPORT')
      await actualizar(dir, mal)
      await db.query(`SELECT unir_secciones($1, $2, 'ADMIN', 'PC-1')`, [mal, bien])
      expect(await datos()).toEqual({ directoria_id: dir, seccion_id: bien })
      const otra = await agregarDir('DIRACE')
      const deOtra = await agregarSec(otra, 'BODEGA')
      await debeFallar(
        `SELECT unir_secciones($1, $2, 'ADMIN', 'PC-1')`,
        [deOtra, bien],
        /misma directoría/
      )
    })

    describe('020: subsección', () => {
      const agregarSub = async (sec: number, nombre: string): Promise<number> =>
        (await uno<{ id: number }>('SELECT agregar_subseccion($1, $2) AS id', [sec, nombre])).id
      const subActual = async (): Promise<number | null> =>
        (
          await uno<{ s: number | null }>(
            'SELECT subseccion_id AS s FROM personal WHERE cedula = $1',
            [cedulaConTelefono]
          )
        ).s
      const actualizarConSub = async (
        dir: number,
        sec: number,
        sub: number | null
      ): Promise<number> => {
        const p = await uno<{ grado_id: number; reparto_id: number; telefono: string }>(
          'SELECT grado_id, reparto_id, telefono FROM personal WHERE cedula = $1',
          [cedulaConTelefono]
        )
        return (
          await uno<{ n: number }>(
            `SELECT actualizar_personal($1, $2, $3, $4, 'PC-1', NULL, $5, $6, $7) AS n`,
            [cedulaConTelefono, p.grado_id, p.reparto_id, p.telefono, dir, sec, sub]
          )
        ).n
      }

      it('guarda la subsección de la persona, que tiene que ser de su sección', async () => {
        const dir = await agregarDir('DIGTIC')
        const sec = await agregarSec(dir, 'SOPORTE')
        const otraSec = await agregarSec(dir, 'REDES')
        const sub = await agregarSub(sec, ' mesa  ayuda ')
        const deOtra = await agregarSub(otraSec, 'CABLEADO')
        const fila = await uno<{ nombre: string }>(
          'SELECT nombre FROM subsecciones WHERE id = $1',
          [sub]
        )
        expect(fila.nombre).toBe('MESA AYUDA')
        await actualizarConSub(dir, sec, sub)
        expect(await subActual()).toBe(sub)
        await debeFallar(
          `SELECT actualizar_personal($1, g, r, t, 'PC-1', NULL, $2, $3, $4)
           FROM (SELECT grado_id g, reparto_id r, telefono t FROM personal WHERE cedula = $1) p`,
          [cedulaConTelefono, dir, sec, deOtra],
          /no es de esa sección/
        )
        await debeFallar('SELECT agregar_subseccion($1, $2)', [sec, 'SUB 1'], /abreviada/)
      })

      it('al cambiar de sección sin subsección, la anterior se borra', async () => {
        const dir = await agregarDir('DIGTIC')
        const sec = await agregarSec(dir, 'SOPORTE')
        const otraSec = await agregarSec(dir, 'REDES')
        const sub = await agregarSub(sec, 'MESA')
        await actualizarConSub(dir, sec, sub)
        await actualizarConSub(dir, otraSec, null)
        expect(await subActual()).toBeNull()
      })

      it('al unir secciones, las subsecciones pasan con el personal', async () => {
        const dir = await agregarDir('DIRACE')
        const bien = await agregarSec(dir, 'SOPORTE')
        const mal = await agregarSec(dir, 'SOPORT')
        const subMal = await agregarSub(mal, 'MESA')
        await actualizarConSub(dir, mal, subMal)
        await db.query(`SELECT unir_secciones($1, $2, 'ADMIN', 'PC-1')`, [mal, bien])
        const fila = await uno<{ sec: number; sub_nombre: string; sub_sec: number }>(
          `SELECT p.seccion_id AS sec, s.nombre AS sub_nombre, s.seccion_id AS sub_sec
           FROM personal p JOIN subsecciones s ON s.id = p.subseccion_id WHERE p.cedula = $1`,
          [cedulaConTelefono]
        )
        expect(fila).toEqual({ sec: bien, sub_nombre: 'MESA', sub_sec: bien })
      })

      it('unir subsecciones mal escritas de la misma sección', async () => {
        const dir = await agregarDir('DIGTIC')
        const sec = await agregarSec(dir, 'SOPORTE')
        const bien = await agregarSub(sec, 'MESA')
        const mal = await agregarSub(sec, 'MEZA')
        await actualizarConSub(dir, sec, mal)
        await db.query(`SELECT unir_subsecciones($1, $2, 'ADMIN', 'PC-1')`, [mal, bien])
        expect(await subActual()).toBe(bien)
      })
    })
  })

  describe('023: registro de ingresos y conservación de datos', () => {
    it('anota entradas, claves fallidas y salidas; un usuario vacío queda como (vacío)', async () => {
      await db.query(`SELECT registrar_ingreso('admin', 'general', 'FALLIDO', 'PC-1')`)
      await db.query(`SELECT registrar_ingreso('admin', '  ', 'FALLIDO', 'PC-1')`)
      await db.query(`SELECT registrar_ingreso('tecnico', 'TÉCNICO DE PRUEBA', 'ENTRADA', 'PC-2')`)
      const { filas } = await uno<{ filas: string[] }>(
        `SELECT array_agg(rol || ' ' || usuario || ' ' || evento || ' ' || pc ORDER BY id) AS filas
         FROM ingresos`
      )
      expect(filas).toEqual([
        'admin general FALLIDO PC-1',
        'admin (vacío) FALLIDO PC-1',
        'tecnico TÉCNICO DE PRUEBA ENTRADA PC-2'
      ])
      await debeFallar(
        `SELECT registrar_ingreso('jefe', 'x', 'ENTRADA', 'PC-1')`,
        [],
        /ingresos_rol_check/
      )
    })

    it('borra solo lo vencido: ingresos viejos, detalle de cargas viejas y cargas sin aplicar', async () => {
      await db.query(
        `INSERT INTO ingresos (fecha, rol, usuario, evento) VALUES
           (now() - interval '13 months', 'admin', 'viejo', 'ENTRADA'),
           (now() - interval '11 months', 'admin', 'reciente', 'ENTRADA')`
      )
      const vieja = await uno<{ id: number }>(
        `INSERT INTO cargas_escalafon (archivo, administrador, aplicada_en, filas_validas)
         VALUES ('viejo.xlsx', 'admin', now() - interval '25 months', 1) RETURNING id`
      )
      const nueva = await uno<{ id: number }>(
        `INSERT INTO cargas_escalafon (archivo, administrador, aplicada_en, filas_validas)
         VALUES ('nuevo.xlsx', 'admin', now() - interval '1 month', 1) RETURNING id`
      )
      await db.query(
        `INSERT INTO cargas_escalafon_detalle (carga_id, cedula, nombres, accion) VALUES
           ($1, '1712345675', 'PERSONA VIEJA', 'ELIMINADO'),
           ($2, '1712345675', 'PERSONA NUEVA', 'NUEVO')`,
        [vieja.id, nueva.id]
      )
      const olvidada = await uno<{ id: number }>(
        `INSERT INTO cargas_escalafon (archivo, administrador, preparada_en, filas_validas)
         VALUES ('olvidado.xlsx', 'admin', now() - interval '2 days', 1) RETURNING id`
      )

      const r = await uno<{
        ingresos_borrados: number
        detalle_borrado: number
        cargas_sin_aplicar: number
      }>('SELECT * FROM depurar_datos_vencidos()')
      expect(r).toEqual({ ingresos_borrados: 1, detalle_borrado: 1, cargas_sin_aplicar: 1 })

      const quedan = await uno<{ ingresos: string[]; detalle: string[]; cargas: number }>(
        `SELECT (SELECT array_agg(usuario ORDER BY usuario) FROM ingresos
                 WHERE usuario IN ('viejo', 'reciente')) AS ingresos,
                (SELECT array_agg(nombres) FROM cargas_escalafon_detalle
                 WHERE carga_id IN ($1, $2)) AS detalle,
                (SELECT count(*)::int FROM cargas_escalafon WHERE id IN ($1, $2, $3)) AS cargas`,
        [vieja.id, nueva.id, olvidada.id]
      )
      // La carga vieja se queda (con sus conteos); solo pierde el detalle con datos personales
      expect(quedan).toEqual({ ingresos: ['reciente'], detalle: ['PERSONA NUEVA'], cargas: 2 })
      // Llamarla otra vez no borra nada mas
      expect(await uno('SELECT * FROM depurar_datos_vencidos()')).toEqual({
        ingresos_borrados: 0,
        detalle_borrado: 0,
        cargas_sin_aplicar: 0
      })
    })
  })

  describe('022: código del equipo', () => {
    const registrar = async (codigo: string | null): Promise<number> => {
      const { numero } = await uno<{ numero: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS numero`
      )
      await db.query(
        `SELECT registrar_ticket($1, $2, '0991234567', 'No enciende', 'PC-1', false, NULL, NULL, $3)`,
        [numero, cedulaConTelefono, codigo]
      )
      return numero
    }
    const codigo = async (id: number): Promise<string | null> =>
      (
        await uno<{ c: string | null }>('SELECT equipo_codigo AS c FROM tickets WHERE id = $1', [
          id
        ])
      ).c

    it('se guarda en MAYÚSCULAS y sin espacios de más; vacío queda sin código', async () => {
      expect(await codigo(await registrar('  fae-cpu  0123 '))).toBe('FAE-CPU 0123')
      expect(await codigo(await registrar('s/n'))).toBe('S/N')
      expect(await codigo(await registrar('   '))).toBeNull()
      expect(await codigo(await registrar(null))).toBeNull()
    })

    it('rechaza un código de más de 30 caracteres, y uno mal escrito guardado directo', async () => {
      const { numero } = await uno<{ numero: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS numero`
      )
      await debeFallar(
        `SELECT registrar_ticket($1, $2, '0991234567', 'No enciende', 'PC-1', false, NULL, NULL, $3)`,
        [numero, cedulaConTelefono, 'X'.repeat(31)],
        /más de 30 caracteres/
      )
      const id = await nuevoTicket()
      await debeFallar(
        `UPDATE tickets SET equipo_codigo = 'cpu-1' WHERE id = $1`,
        [id],
        /equipo_codigo_formato/
      )
    })
  })

  // Va al final: aplica cargas que eliminan y desactivan personas del escalafon de la prueba
  describe('021: actualizar escalafón', () => {
    interface Fila {
      cedula: string
      nombres: string
      sexo: string
      telefono: string | null
      grado: string
      reparto: string
    }
    interface Resumen {
      carga: number
      filasValidas: number
      vigentesActuales: number
      pocos: boolean
      nuevos: number
      actualizados: number
      reactivados: number
      sinCambios: number
      noVigentes: number
      eliminados: number
      gradosNuevos: string[]
      repartosNuevos: string[]
    }

    // El escalafon actual de la prueba, como si fuera el Excel
    const excelActual = async (): Promise<Fila[]> => {
      const { filas } = await uno<{ filas: Fila[] }>(
        `SELECT jsonb_agg(jsonb_build_object('cedula', p.cedula, 'nombres', p.nombres,
           'sexo', p.sexo, 'telefono', p.telefono, 'grado', g.nombre, 'reparto', r.nombre)) AS filas
         FROM personal p JOIN grados g ON g.id = p.grado_id JOIN repartos r ON r.id = p.reparto_id
         WHERE p.vigente`
      )
      return filas
    }
    const preparar = async (filas: Fila[]): Promise<number> =>
      (
        await uno<{ carga: number }>(
          `SELECT preparar_escalafon('prueba.xlsx', $1, 0, 'ADMIN', 'PC-1') AS carga`,
          [JSON.stringify(filas)]
        )
      ).carga
    const vistaPrevia = async (carga: number): Promise<Resumen> =>
      (await uno<{ r: Resumen }>('SELECT vista_previa_escalafon($1) AS r', [carga])).r
    const aplicar = async (carga: number, confirmar = false): Promise<Resumen> =>
      (await uno<{ r: Resumen }>('SELECT aplicar_escalafon($1, $2) AS r', [carga, confirmar])).r
    const persona = async (
      cedula: string
    ): Promise<{ vigente: boolean; grado: string; telefono: string | null } | undefined> =>
      uno(
        `SELECT p.vigente, g.nombre AS grado, p.telefono FROM personal p
         JOIN grados g ON g.id = p.grado_id WHERE p.cedula = $1`,
        [cedula]
      )

    // Una cedula valida que no esta en la base: provincia 17 y digito verificador modulo 10
    async function cedulaNueva(semilla: number): Promise<string> {
      for (let n = semilla; ; n++) {
        const nueve = '17' + String(n).padStart(7, '0')
        let suma = 0
        for (let i = 0; i < 9; i++) {
          let v = Number(nueve[i]) * (i % 2 === 0 ? 2 : 1)
          if (v > 9) v -= 9
          suma += v
        }
        const cedula = nueve + ((10 - (suma % 10)) % 10)
        const { existe } = await uno<{ existe: boolean }>(
          'SELECT EXISTS (SELECT 1 FROM personal WHERE cedula = $1) AS existe',
          [cedula]
        )
        if (!existe) return cedula
      }
    }

    it('cedula_valida coincide con la validación de la app', async () => {
      const valida = async (c: string): Promise<boolean> =>
        (await uno<{ v: boolean }>('SELECT cedula_valida($1) AS v', [c])).v
      expect(await valida(cedulaConTelefono)).toBe(true)
      expect(await valida(await cedulaNueva(1234567))).toBe(true)
      expect(await valida('1700000000')).toBe(false)
      expect(await valida('3012345678')).toBe(false)
      expect(await valida('17123')).toBe(false)
    })

    it('el mismo escalafón no cambia nada', async () => {
      const filas = await excelActual()
      const r = await vistaPrevia(await preparar(filas))
      expect(r).toMatchObject({
        filasValidas: filas.length,
        sinCambios: filas.length,
        nuevos: 0,
        actualizados: 0,
        reactivados: 0,
        noVigentes: 0,
        eliminados: 0,
        pocos: false
      })
    })

    it('rechaza cédulas inválidas o repetidas sin crear la carga', async () => {
      const filas = await excelActual()
      await debeFallar(
        `SELECT preparar_escalafon('x.xlsx', $1, 0, 'ADMIN', 'PC-1')`,
        [JSON.stringify([...filas.slice(0, 5), { ...filas[0], cedula: '1700000000' }])],
        /fila inválida/
      )
      await debeFallar(
        `SELECT preparar_escalafon('x.xlsx', $1, 0, 'ADMIN', 'PC-1')`,
        [JSON.stringify([...filas.slice(0, 5), filas[0]])],
        /repetidas/
      )
      await debeFallar(
        `SELECT preparar_escalafon('x.xlsx', '[]', 0, 'ADMIN', 'PC-1')`,
        [],
        /no tiene personal/
      )
    })

    it('aplica: nuevos, cambios, no vigentes con tickets y eliminados sin historia', async () => {
      const filas = await excelActual()
      // Con ticket: queda no vigente. Sin historia: se elimina.
      const conTicket = cedulaSinTelefono
      await nuevoTicket(conTicket)
      const { cedula: sinHistoria } = await uno<{ cedula: string }>(
        `SELECT p.cedula FROM personal p
         WHERE NOT persona_con_historia(p.cedula) AND p.cedula NOT IN ($1, $2) LIMIT 1`,
        [cedulaConTelefono, conTicket]
      )
      const nueva = await cedulaNueva(7654321)
      const cambia = filas.find(
        (f) => ![conTicket, sinHistoria, cedulaConTelefono].includes(f.cedula)
      ) as Fila
      const excel = filas
        .filter((f) => f.cedula !== conTicket && f.cedula !== sinHistoria)
        .map((f) =>
          f.cedula === cambia.cedula ? { ...f, grado: 'GRADONUEVO', telefono: '0987654321' } : f
        )
      excel.push({
        cedula: nueva,
        nombres: 'PERSONA  NUEVA DE PRUEBA',
        sexo: 'F',
        telefono: 'SN',
        grado: 'SLDO',
        reparto: 'COMG'
      })

      const carga = await preparar(excel)
      const previa = await vistaPrevia(carga)
      expect(previa).toMatchObject({
        nuevos: 1,
        actualizados: 1,
        noVigentes: 1,
        eliminados: 1,
        gradosNuevos: ['GRADONUEVO']
      })
      // Lo que se ve antes es lo que se hace
      const hecho = await aplicar(carga)
      expect(hecho).toEqual(previa)

      expect(await persona(conTicket)).toMatchObject({ vigente: false })
      expect(await persona(sinHistoria)).toBeUndefined()
      expect(await persona(nueva)).toEqual({ vigente: true, grado: 'SLDO', telefono: null })
      expect(await persona(cambia.cedula)).toMatchObject({
        vigente: true,
        grado: 'GRADONUEVO',
        telefono: '0987654321'
      })
      const { nombres } = await uno<{ nombres: string }>(
        'SELECT nombres FROM personal WHERE cedula = $1',
        [nueva]
      )
      expect(nombres).toBe('PERSONA NUEVA DE PRUEBA')

      // Queda registrado quien y que; la tabla de paso se vacia
      const { acciones } = await uno<{ acciones: string[] }>(
        `SELECT array_agg(accion ORDER BY accion) AS acciones FROM cargas_escalafon_detalle
         WHERE carga_id = $1`,
        [carga]
      )
      expect(acciones).toEqual(['ACTUALIZADO', 'ELIMINADO', 'NO VIGENTE', 'NUEVO'])
      const { paso, aplicada } = await uno<{ paso: number; aplicada: boolean }>(
        `SELECT (SELECT count(*)::int FROM escalafon_nuevo WHERE carga_id = $1) AS paso,
                (SELECT aplicada_en IS NOT NULL FROM cargas_escalafon WHERE id = $1) AS aplicada`,
        [carga]
      )
      expect({ paso, aplicada }).toEqual({ paso: 0, aplicada: true })

      // Una carga aplicada no se vuelve a aplicar
      await debeFallar('SELECT aplicar_escalafon($1, false)', [carga], /ya se aplicó/)

      // Quien no esta vigente no puede generar tickets; sus tickets viejos siguen
      await debeFallar(
        `INSERT INTO tickets (cedula, telefono, descripcion, pc_registro)
         VALUES ($1, '0991234567', 'No enciende', 'PC-PRUEBA')`,
        [conTicket],
        /ya no consta en el escalafón/
      )
      const { tickets } = await uno<{ tickets: number }>(
        'SELECT count(*)::int AS tickets FROM tickets WHERE cedula = $1',
        [conTicket]
      )
      expect(tickets).toBeGreaterThan(0)

      // Si vuelve a aparecer en un Excel nuevo, se reactiva
      const otra = await preparar([
        ...(await excelActual()),
        filas.find((f) => f.cedula === conTicket) as Fila
      ])
      expect(await aplicar(otra)).toMatchObject({ reactivados: 1, noVigentes: 0, eliminados: 0 })
      expect(await persona(conTicket)).toMatchObject({ vigente: true })
    })

    it('081: los equipos de quien sale o cambia de reparto quedan sin responsable', async () => {
      // Se deshace al final: las pruebas que siguen cuentan con el escalafon de antes
      await db.query('SAVEPOINT prueba_081')
      try {
        await probarEquiposLibres()
      } finally {
        await db.query('ROLLBACK TO SAVEPOINT prueba_081')
      }
    })

    async function probarEquiposLibres(): Promise<void> {
      const filas = await excelActual()
      // Tres personas sin historia: una sale, otra pasa a otro reparto y otra pasa al reparto
      // donde ya esta su equipo
      const { cedulas } = await uno<{ cedulas: string[] }>(
        `SELECT array_agg(cedula) AS cedulas FROM (
           SELECT p.cedula FROM personal p
           WHERE p.vigente AND NOT persona_con_historia(p.cedula) ORDER BY p.cedula LIMIT 3) x`
      )
      const [sale, cambia, llega] = cedulas
      const reparto = (c: string): string => (filas.find((f) => f.cedula === c) as Fila).reparto
      const { otro } = await uno<{ otro: string }>(
        'SELECT nombre AS otro FROM repartos WHERE nombre <> $1 ORDER BY id LIMIT 1',
        [reparto(cambia)]
      )
      const { destino, destinoId } = await uno<{ destino: string; destinoId: number }>(
        'SELECT nombre AS destino, id AS "destinoId" FROM repartos WHERE nombre <> $1 ORDER BY id LIMIT 1',
        [reparto(llega)]
      )
      const equipo = async (cedula: string, repartoId?: number): Promise<number> =>
        (
          await uno<{ id: number }>(
            `INSERT INTO equipos (codigo, reparto_id, responsable_cedula)
             VALUES ($1, coalesce($2, (SELECT reparto_id FROM personal WHERE cedula = $3)), $3)
             RETURNING id`,
            [`PRUEBA-081-${cedula}`, repartoId ?? null, cedula]
          )
        ).id
      const deSale = await equipo(sale)
      const deCambia = await equipo(cambia)
      const deLlega = await equipo(llega, destinoId)

      const carga = await preparar(
        filas
          .filter((f) => f.cedula !== sale)
          .map((f) =>
            f.cedula === cambia
              ? { ...f, reparto: otro }
              : f.cedula === llega
                ? { ...f, reparto: destino }
                : f
          )
      )
      // Antes de aplicar se ven los dos que quedan libres; quien sale ya no se elimina
      expect(await vistaPrevia(carga)).toMatchObject({
        equiposLibres: 2,
        eliminados: 0,
        noVigentes: 1
      })
      const antes = await db.query<{ equipo_id: number; motivo: string }>(
        'SELECT equipo_id, motivo FROM equipos_que_quedan_libres($1) ORDER BY equipo_id',
        [carga]
      )
      expect(antes.rows).toEqual([
        { equipo_id: deSale, motivo: 'ya no consta en el escalafón' },
        { equipo_id: deCambia, motivo: `pasa a ${otro}` }
      ])

      // Antes del 081 fallaba con equipos_responsable_cedula_fkey
      expect(await aplicar(carga)).toMatchObject({ equiposLibres: 2 })
      expect(await persona(sale)).toMatchObject({ vigente: false })
      const situacion = async (id: number): Promise<string> =>
        (
          await uno<{ s: string }>('SELECT situacion_equipo(e) AS s FROM equipos e WHERE id = $1', [
            id
          ])
        ).s
      expect(await situacion(deSale)).toBe('SIN CUSTODIO')
      expect(await situacion(deCambia)).toBe('SIN CUSTODIO')
      expect(await situacion(deLlega)).toBe('CON RESPONSABLE')

      // Queda el movimiento, el detalle de la persona y la lista de la carga aplicada
      const { movimientos } = await uno<{ movimientos: number }>(
        `SELECT count(*)::int AS movimientos FROM equipos_movimientos
         WHERE pc = 'ESCALAFON ' || $1 AND tipo = 'CAMBIO DE CUSTODIO' AND a_cedula IS NULL`,
        [carga]
      )
      expect(movimientos).toBe(2)
      const { detalle } = await uno<{ detalle: string }>(
        'SELECT detalle FROM cargas_escalafon_detalle WHERE carga_id = $1 AND cedula = $2',
        [carga, sale]
      )
      expect(detalle).toMatch(/deja sin responsable: /)
      const despues = await db.query('SELECT equipo_id FROM equipos_que_quedan_libres($1)', [carga])
      expect(despues.rows.map((f) => f.equipo_id).sort()).toEqual([deSale, deCambia].sort())
    }

    it('un Excel con mucho menos personal pide confirmación y no cambia nada', async () => {
      const filas = await excelActual()
      const carga = await preparar(filas.slice(0, 10))
      expect(await vistaPrevia(carga)).toMatchObject({ pocos: true, filasValidas: 10 })
      await debeFallar('SELECT aplicar_escalafon($1, false)', [carga], /Confirme que el archivo/)
      const { vigentes } = await uno<{ vigentes: number }>(
        'SELECT count(*)::int AS vigentes FROM personal WHERE vigente'
      )
      expect(vigentes).toBe(filas.length)
      await db.query('SELECT descartar_escalafon($1)', [carga])
      const { quedan } = await uno<{ quedan: number }>(
        'SELECT count(*)::int AS quedan FROM cargas_escalafon WHERE id = $1',
        [carga]
      )
      expect(quedan).toBe(0)
    })

    it('el aviso de los 6 meses cuenta desde la carga inicial del 22-dic-2025', async () => {
      const { archivo } = await uno<{ archivo: string }>(
        `SELECT archivo FROM cargas_escalafon WHERE administrador = 'inicial'`
      )
      expect(archivo).toMatch(/22-DIC-2025/)
    })
  })

  describe('024: lista inicial de directorías, secciones y subsecciones', () => {
    it('carga la lista de la matriz con directoría, sección y subsección', async () => {
      // Las otras pruebas agregan directorias propias: se cuentan solo las de la lista
      const { total } = await uno<{ total: number }>(
        `SELECT count(*)::int AS total FROM directorias WHERE nombre IN ('DIRACE', 'DIRABA',
           'SEGRAL', 'COMGRAL', 'ESTMAYOR', 'COMSOC', 'CONTRATOS', 'DEFAEREA', 'DIPLAN', 'MANTO',
           'DIRSIN', 'DIRSIS', 'DIRTIC', 'FINANZAS', 'INFRA', 'INSPEC', 'INTELIG', 'JURIDICO',
           'LOGISTICA', 'RELINTER', 'RRHH', 'SANIDAD')`
      )
      expect(total).toBe(22)
      const { secciones } = await uno<{ secciones: string[] }>(
        `SELECT array_agg(s.nombre::text ORDER BY s.nombre) AS secciones
         FROM secciones s JOIN directorias d ON d.id = s.directoria_id
         WHERE d.nombre = 'FINANZAS'`
      )
      expect(secciones).toEqual([
        'CONTABILID',
        'CONTBIENES',
        'EVALUACION',
        'GESTION',
        'PRESUPUEST',
        'TESORERIA'
      ])
      const { subsecciones } = await uno<{ subsecciones: string[] }>(
        `SELECT array_agg(u.nombre::text ORDER BY u.nombre) AS subsecciones
         FROM subsecciones u
         JOIN secciones s ON s.id = u.seccion_id
         JOIN directorias d ON d.id = s.directoria_id
         WHERE d.nombre = 'DIRACE' AND s.nombre = 'COMPRAS'`
      )
      expect(subsecciones).toEqual(['CONTRACT', 'PLANIF', 'PRECONTRAC', 'SEGUIM'])
    })
  })

  describe('030: se quitan el correo y las hojas firmadas', () => {
    it('ya no existen el correo, las hojas firmadas ni los avisos por correo', async () => {
      const { tablas } = await uno<{ tablas: number }>(
        `SELECT count(*)::int AS tablas FROM information_schema.tables
         WHERE table_schema = 'verif_migraciones'
           AND table_name IN ('hojas_firmadas', 'notificaciones')`
      )
      expect(tablas).toBe(0)
      // El correo de la persona y guardar_correo volvieron en la 045, solo como dato (sin avisos)
      const { funciones } = await uno<{ funciones: number }>(
        `SELECT count(*)::int AS funciones FROM pg_proc p
         JOIN pg_namespace n ON n.oid = p.pronamespace
         WHERE n.nspname = 'verif_migraciones'
           AND p.proname IN ('adjuntar_hoja_firmada', 'marcar_aviso_enviado', 'tickets_notificar')`
      )
      expect(funciones).toBe(0)
      // Registrar y solucionar un ticket sigue funcionando sin los avisos
      const id = await nuevoTicket()
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        id,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET estado_id = 5, categoria_id = 1, falla_encontrada = 'X', solucion = 'Y'
         WHERE id = $1`,
        [id]
      )
      expect(await estado(id)).toBe(5)
    })
  })

  describe('029: un plazo para cada estado y NO SOLUCIONADO', () => {
    const plazos = async (dias: string, meses: string): Promise<void> => {
      await db.query(`UPDATE configuracion SET valor = $1 WHERE clave = 'dias_repuesto'`, [dias])
      await db.query(`UPDATE configuracion SET valor = $1 WHERE clave = 'meses_archivado'`, [meses])
    }
    // Ticket tomado y puesto EN ESPERA, con o sin el equipo en TICs
    async function enEspera(conEquipo: boolean): Promise<number> {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Router dañado', 'PC-1', $3,
                                        $4, $5)`,
        [
          n,
          cedulaConTelefono,
          conEquipo,
          conEquipo ? 'El solicitante' : null,
          conEquipo ? 'TP-Link' : null
        ]
      )
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        n,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET estado_id = 3, motivo_espera = 'Falta el repuesto' WHERE id = $1`,
        [n]
      )
      return n
    }
    const devolver = (id: number): Promise<unknown> =>
      db.query(
        `UPDATE tickets SET equipo_devuelto_en = now(), motivo_devolucion = 'Pasaron los 7 días',
                            equipo_retirado_por = 'El solicitante'
         WHERE id = $1`,
        [id]
      )

    it('los plazos son 30 días en espera, 3 meses archivado y 7 días para atender', async () => {
      const fila = await uno<{
        dias: number
        meses: number
        atencion: number
        espera: boolean
        archivo: boolean
      }>(
        `SELECT dias_repuesto() AS dias, meses_archivado() AS meses, dias_atencion() AS atencion,
                fin_espera_repuesto('2026-01-10') = '2026-02-09'::timestamptz AS espera,
                fin_archivado('2026-01-31') = '2026-04-30'::timestamptz AS archivo`
      )
      expect(fila).toEqual({ dias: 30, meses: 3, atencion: 7, espera: true, archivo: true })
    })

    it('EN ESPERA no se archiva por los 7 días del equipo: se devuelve el equipo y sigue en espera', async () => {
      const id = await enEspera(true)
      await db.query(`UPDATE configuracion SET valor = '0' WHERE clave = 'dias_espera'`)
      await uno('SELECT archivar_vencidos()')
      await db.query(`UPDATE configuracion SET valor = '7' WHERE clave = 'dias_espera'`)
      expect(await estado(id)).toBe(3)
      await devolver(id)
      expect(await estado(id)).toBe(3)
      await debeFallar(
        'UPDATE tickets SET estado_id = 4 WHERE id = $1',
        [id],
        /todavía no cumple 30 días en espera/
      )
    })

    it('al llegar el repuesto con el equipo devuelto, la persona lo trae de nuevo', async () => {
      const id = await enEspera(true)
      await devolver(id)
      // La app manda siempre quien trae el equipo y el modelo, aunque vengan vacios
      await debeFallar(
        `UPDATE tickets SET estado_id = 2, equipo_entregado_por = NULL, equipo_marca_modelo = NULL
         WHERE id = $1`,
        [id],
        /la persona debe traerlo de nuevo/
      )
      await db.query(
        `UPDATE tickets SET estado_id = 2, equipo_entregado_por = 'el solicitante',
                            equipo_marca_modelo = 'TP-Link'
         WHERE id = $1`,
        [id]
      )
      const fila = await uno<{ devuelto: boolean; recibido: boolean; nota: string }>(
        `SELECT t.equipo_devuelto_en IS NULL AS devuelto, t.equipo_recibido_en = now() AS recibido,
                h.nota
         FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id
         WHERE t.id = $1 ORDER BY h.id DESC LIMIT 1`,
        [id]
      )
      expect(fila).toEqual({
        devuelto: true,
        recibido: true,
        nota: 'Llegó el repuesto: EL SOLICITANTE trajo de nuevo el equipo, el plazo empieza de nuevo'
      })
    })

    it('a los 30 días en espera se archiva, también sin equipo, con la fecha del vencimiento', async () => {
      const id = await enEspera(false)
      await plazos('0', '3')
      await uno('SELECT archivar_vencidos()')
      await plazos('30', '3')
      const fila = await uno<{ estado: number; igual: boolean; nota: string }>(
        `SELECT t.estado_id AS estado, t.archivado_en = t.en_espera_desde AS igual, h.nota
         FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id AND h.estado_nuevo = 4
         WHERE t.id = $1`,
        [id]
      )
      expect(fila).toEqual({
        estado: 4,
        igual: true,
        nota: 'Archivado automáticamente: pasaron 0 días en espera sin el repuesto'
      })
    })

    it('a los 3 meses archivado se cierra solo como NO SOLUCIONADO y ya no se reabre', async () => {
      const id = await enEspera(false)
      await plazos('0', '0')
      await uno('SELECT archivar_vencidos()')
      await plazos('30', '3')
      const fila = await uno<{ estado: string; final: boolean; nota: string }>(
        `SELECT e.nombre AS estado, e.final, h.nota
         FROM tickets t JOIN estados e ON e.id = t.estado_id
         JOIN ticket_historial h ON h.ticket_id = t.id AND h.estado_nuevo = 7
         WHERE t.id = $1`,
        [id]
      )
      expect(fila).toEqual({
        estado: 'NO SOLUCIONADO',
        final: true,
        nota: 'Cerrado automáticamente como NO SOLUCIONADO: pasaron 0 meses archivado sin solución'
      })
      await debeFallar(
        'UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1',
        [id, tecnico],
        /No se puede pasar de NO SOLUCIONADO a SIENDO ATENDIDO/
      )
      await debeFallar(
        `UPDATE tickets SET descripcion = 'Otra' WHERE id = $1`,
        [id],
        /ya está cerrado \(NO SOLUCIONADO\)/
      )
    })

    it('antes de los 3 meses no se cierra, y con el equipo en TICs primero hay que devolverlo', async () => {
      const id = await enEspera(true)
      await plazos('0', '3')
      await uno('SELECT archivar_vencidos()')
      expect(await estado(id)).toBe(4)
      await debeFallar('UPDATE tickets SET estado_id = 7 WHERE id = $1', [id], /devolver el equipo/)
      await devolver(id)
      await debeFallar(
        'UPDATE tickets SET estado_id = 7 WHERE id = $1',
        [id],
        /Todavía no se cumplen los 3 meses archivado/
      )
      await plazos('0', '0')
      await uno('SELECT archivar_vencidos()')
      await plazos('30', '3')
      expect(await estado(id)).toBe(7)
    })
  })

  describe('026: sin DIRLOG', () => {
    it('no queda la directoría DIRLOG ni su sección GESCOMPUBL; LOGISTICA sigue', async () => {
      const { dirlog, gescompubl, logistica } = await uno<{
        dirlog: number
        gescompubl: number
        logistica: number
      }>(
        `SELECT (SELECT count(*)::int FROM directorias WHERE nombre = 'DIRLOG') AS dirlog,
                (SELECT count(*)::int FROM secciones WHERE nombre = 'GESCOMPUBL') AS gescompubl,
                (SELECT count(*)::int FROM directorias WHERE nombre = 'LOGISTICA') AS logistica`
      )
      expect({ dirlog, gescompubl, logistica }).toEqual({ dirlog: 0, gescompubl: 0, logistica: 1 })
    })
  })

  describe('025: cédula de quien deja y de quien retira el equipo', () => {
    // Cedulas inventadas: 1712345675 es valida (digito verificador correcto) y 1712345670 no
    const registrar = async (cedulaDeja: string | null): Promise<number> => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'No enciende', 'PC-1', true,
                                        'cbos. pérez juan', 'HP', NULL, $3)`,
        [n, cedulaConTelefono, cedulaDeja]
      )
      return n
    }
    const cedulas = async (
      id: number
    ): Promise<{ deja: string | null; retira: string | null; retirado: string | null }> =>
      uno(
        `SELECT equipo_entregado_cedula AS deja, equipo_retirado_cedula AS retira,
                equipo_retirado_por AS retirado
         FROM tickets WHERE id = $1`,
        [id]
      )

    it('guarda la cédula de quien deja el equipo y rechaza una cédula inválida', async () => {
      const id = await registrar(' 1712345675 ')
      expect((await cedulas(id)).deja).toBe('1712345675')
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await debeFallar(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'X', 'PC-1', true, 'JUAN', 'HP',
                                        NULL, '1712345670')`,
        [n, cedulaConTelefono],
        /equipo_entregado_cedula_valida/
      )
    })

    it('sin equipo en TICs no guarda cédula de quien deja', async () => {
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Clave', 'PC-1', false, 'JUAN', 'HP',
                                        NULL, '1712345675')`,
        [n, cedulaConTelefono]
      )
      expect((await cedulas(n)).deja).toBeNull()
    })

    it('al solucionar guarda quién retira con su cédula; al reactivar se quitan los dos', async () => {
      const id = await registrar(cedulaConTelefono)
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        id,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET estado_id = 5, categoria_id = 1, falla_encontrada = 'Fuente',
                            solucion = 'Cambio de fuente', equipo_retirado_por = 'sgos. lópez ana',
                            equipo_retirado_cedula = '1712345675'
         WHERE id = $1`,
        [id]
      )
      expect(await cedulas(id)).toEqual({
        deja: cedulaConTelefono,
        retira: '1712345675',
        retirado: 'SGOS. LÓPEZ ANA'
      })
      // La persona trae el equipo de nuevo: quien lo retiro y su cedula se quitan
      await db.query(
        `UPDATE tickets SET estado_id = 2, motivo_reactivacion = 'Volvió a fallar',
                            equipo_entregado_por = 'otra persona', equipo_marca_modelo = 'HP'
         WHERE id = $1`,
        [id]
      )
      expect(await cedulas(id)).toEqual({ deja: null, retira: null, retirado: null })
    })

    it('no deja una cédula sin nombre', async () => {
      const id = await nuevoTicket()
      await db.query(`UPDATE tickets SET equipo_entregado_cedula = '1712345675' WHERE id = $1`, [
        id
      ])
      expect((await cedulas(id)).deja).toBeNull()
    })
  })

  describe('031: cierre de año', () => {
    // Pone la fecha de registro de un ticket en un ano pasado. creado_en no se puede cambiar (lo
    // impide tickets_antes), asi que para preparar la prueba se apagan los disparadores un momento.
    const delAnio = async (id: number, anio: number): Promise<void> => {
      await db.query('SET session_replication_role = replica')
      await db.query(
        `UPDATE tickets SET creado_en = make_timestamptz($2, 6, 15, 10, 0, 0, 'America/Guayaquil')
         WHERE id = $1`,
        [id, anio]
      )
      await db.query('SET session_replication_role = origin')
    }
    const fila = async (
      id: number
    ): Promise<{ estado_id: number; cierre_anio: number | null; devuelto: boolean }> =>
      uno(
        `SELECT estado_id, cierre_anio, equipo_devuelto_en IS NOT NULL AS devuelto
         FROM tickets WHERE id = $1`,
        [id]
      )

    it('los últimos 7 días del año no se reciben equipos', async () => {
      const recibe = async (fecha: string): Promise<boolean> =>
        (await uno<{ r: boolean }>('SELECT recibe_equipos($1::date) AS r', [fecha])).r
      expect(await recibe('2026-12-24')).toBe(true)
      expect(await recibe('2026-12-25')).toBe(false)
      expect(await recibe('2026-12-31')).toBe(false)
      expect(await recibe('2027-01-01')).toBe(true)

      // Si hoy cae dentro de los ultimos dias (aqui, con 400 dias), la base no deja recibir equipos
      await db.query(
        `UPDATE configuracion SET valor = '400' WHERE clave = 'dias_sin_recibir_fin_anio'`
      )
      const { n } = await uno<{ n: number }>(
        `SELECT reservar_numero_ticket('PC-1', (SELECT min(id) FROM repartos)) AS n`
      )
      await debeFallar(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'No enciende', 'PC-1', true,
                                        'JUAN', 'HP', NULL, '1712345675')`,
        [n, cedulaConTelefono],
        /últimos 400 días del año no se reciben equipos/
      )
      // Sin equipo si se registra
      await db.query(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Clave de correo', 'PC-1')`,
        [n, cedulaConTelefono]
      )
      await db.query(
        `UPDATE configuracion SET valor = '7' WHERE clave = 'dias_sin_recibir_fin_anio'`
      )
    })

    it('cierra los tickets abiertos del año como NO SOLUCIONADO, una sola vez', async () => {
      const pendiente = await nuevoTicket()
      const conEquipo = await nuevoTicket()
      await db.query('UPDATE tickets SET equipo_recibido_en = now() WHERE id = $1', [conEquipo])
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        conEquipo,
        tecnico
      ])
      const solucionado = await nuevoTicket()
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        solucionado,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET estado_id = 5, categoria_id = 1, falla_encontrada = 'X', solucion = 'Y'
         WHERE id = $1`,
        [solucionado]
      )
      for (const id of [pendiente, conEquipo, solucionado]) await delAnio(id, 2020)

      const { cerrados } = await uno<{ cerrados: number }>('SELECT cerrar_anio(2020) AS cerrados')
      expect(cerrados).toBe(2)
      expect(await fila(pendiente)).toEqual({ estado_id: 7, cierre_anio: 2020, devuelto: false })
      // El equipo sigue en TICs, por devolver
      expect(await fila(conEquipo)).toEqual({ estado_id: 7, cierre_anio: 2020, devuelto: false })
      expect((await fila(solucionado)).estado_id).toBe(5)
      const nota = await uno<{ nota: string; fecha: string }>(
        `SELECT nota, to_char(fecha AT TIME ZONE 'America/Guayaquil', 'YYYY-MM-DD') AS fecha
         FROM ticket_historial WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1`,
        [conEquipo]
      )
      expect(nota.nota).toMatch(/^Cerrado por fin del año 2020: .* ticket nuevo · El equipo sigue/)
      expect(nota.fecha).toBe('2020-12-31')

      // Una sola vez por ano
      expect((await uno<{ c: number }>('SELECT cerrar_anio(2020) AS c')).c).toBe(0)
      await debeFallar('SELECT cerrar_anio(2999)', [], /todavía no termina/)
    })

    it('después del cierre: se devuelve el equipo, pero no se modifica ni se reactiva', async () => {
      const conEquipo = await nuevoTicket()
      await db.query('UPDATE tickets SET equipo_recibido_en = now() WHERE id = $1', [conEquipo])
      const solucionado = await nuevoTicket()
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        solucionado,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET estado_id = 5, categoria_id = 1, falla_encontrada = 'X', solucion = 'Y'
         WHERE id = $1`,
        [solucionado]
      )
      for (const id of [conEquipo, solucionado]) await delAnio(id, 2019)
      // archivar_vencidos (lo llaman las apps) cierra los anos pendientes
      await uno('SELECT archivar_vencidos()')
      expect(await fila(conEquipo)).toEqual({ estado_id: 7, cierre_anio: 2019, devuelto: false })

      await db.query(
        `UPDATE tickets SET equipo_devuelto_en = now(), motivo_devolucion = 'Cierre del año',
                            equipo_retirado_por = 'juan', equipo_retirado_cedula = '1712345675'
         WHERE id = $1`,
        [conEquipo]
      )
      expect((await fila(conEquipo)).devuelto).toBe(true)
      await debeFallar(
        `UPDATE tickets SET descripcion = 'otra' WHERE id = $1`,
        [conEquipo],
        /ya está cerrado \(NO SOLUCIONADO\)/
      )
      await debeFallar(
        `UPDATE tickets SET estado_id = 2, motivo_reactivacion = 'Volvió a fallar' WHERE id = $1`,
        [solucionado],
        /El año 2019 ya se cerró/
      )
    })

    it('sin el cierre, un ticket abierto no pasa a NO SOLUCIONADO', async () => {
      const id = await nuevoTicket()
      await debeFallar(
        'UPDATE tickets SET estado_id = 7 WHERE id = $1',
        [id],
        /Solo un ticket archivado pasa a NO SOLUCIONADO/
      )
    })
  })

  describe('032: control de claves', () => {
    it('exige una clave segura: 8 caracteres, mayúscula, minúscula, número, sin espacios', async () => {
      for (const mala of [
        'Corta1',
        'sinmayuscula1',
        'SINMINUSCULA1',
        'SinNumeros',
        'Con Espacio1'
      ]) {
        await debeFallar('SELECT revisar_clave_segura($1)', [mala], /La clave/)
      }
      await debeFallar('SELECT revisar_clave_segura($1)', ['abcdefg1'], /mayúscula/)
      await db.query('SELECT revisar_clave_segura($1)', ['Ñandú2026x'])
    })

    it('el administrador crea otro con clave temporal segura y no repite la clave anterior', async () => {
      const { clave } = await uno<{ clave: string }>(
        `SELECT crear_administrador(' Nuevo.Admin ', 'sgos. lópez') AS clave`
      )
      expect(clave).toMatch(/^[A-Z]{4}[a-z]{3}[2-9]{3}$/)
      const fila = await uno<{ id: number; clave_temporal: boolean }>(
        'SELECT id, clave_temporal FROM verificar_administrador($1, $2)',
        ['nuevo.admin', clave]
      )
      expect(fila.clave_temporal).toBe(true)
      await debeFallar(`SELECT crear_administrador('nuevo.admin', 'X')`, [], /Ya existe/)
      await debeFallar(`SELECT crear_administrador('con espacio', 'X')`, [], /de 3 a 30/)
      // Al cambiarla no puede repetir la misma
      await debeFallar(`SELECT cambiar_clave('nuevo.admin', $1, $1)`, [clave], /distinta/)
      const { codigo } = await uno<{ codigo: string }>(
        `SELECT cambiar_clave('nuevo.admin', $1, 'Propia2026') AS codigo`,
        [clave]
      )
      expect(codigo).not.toBeNull()
      // Restablecer: clave temporal nueva y vuelve a pedir cambiarla
      const { nueva } = await uno<{ nueva: string }>(
        'SELECT restablecer_clave_administrador($1) AS nueva',
        [fila.id]
      )
      const otra = await uno<{ clave_temporal: boolean }>(
        'SELECT clave_temporal FROM verificar_administrador($1, $2)',
        ['nuevo.admin', nueva]
      )
      expect(otra.clave_temporal).toBe(true)
    })

    it('nadie se desactiva a sí mismo y siempre queda un administrador activo', async () => {
      const { id } = await uno<{ id: number }>(
        `SELECT id FROM administradores WHERE usuario = 'general'`
      )
      await debeFallar('SELECT activar_administrador($1, false, $1)', [id], /a sí mismo/)
      await db.query('UPDATE administradores SET activo = false WHERE id <> $1', [id])
      await debeFallar(
        'SELECT activar_administrador($1, false, 0)',
        [id],
        /al menos un administrador/
      )
      await db.query('UPDATE administradores SET activo = true')
    })

    it('el técnico crea su clave la primera vez, entra con ella y se bloquea a los 5 fallos', async () => {
      const { id: t } = await uno<{ id: number }>(
        `INSERT INTO tecnicos (nombres) VALUES ('TÉC. CLAVES') RETURNING id`
      )
      const entrar = (clave: string): Promise<{ id: number | null; sin_clave: boolean | null }> =>
        uno('SELECT id, sin_clave FROM verificar_tecnico($1, $2)', [t, clave])

      expect(await entrar('')).toEqual({ id: t, sin_clave: true })
      await debeFallar('SELECT crear_clave_tecnico($1, $2)', [t, 'corta'], /al menos 8/)
      await db.query('SELECT crear_clave_tecnico($1, $2)', [t, 'Tecnico2026'])
      await debeFallar('SELECT crear_clave_tecnico($1, $2)', [t, 'Otra2026x'], /ya tiene clave/)
      expect(await entrar('Tecnico2026')).toEqual({ id: t, sin_clave: false })
      expect((await entrar('mala')).id).toBeNull()

      // Cambiar: exige la actual y no repetirla
      const { ok } = await uno<{ ok: boolean }>('SELECT cambiar_clave_tecnico($1, $2, $3) AS ok', [
        t,
        'equivocada',
        'Nueva2026x'
      ])
      expect(ok).toBe(false)
      await debeFallar(
        'SELECT cambiar_clave_tecnico($1, $2, $2)',
        [t, 'Tecnico2026'],
        /distinta de la anterior/
      )

      // Ya van 2 fallos (la clave mala y la actual equivocada al cambiar): 3 mas bloquean
      for (let i = 0; i < 3; i++) await entrar('mala')
      await debeFallar('SELECT * FROM verificar_tecnico($1, $2)', [t, 'Tecnico2026'], /Demasiados/)
      // Restablecer: lo desbloquea y la proxima vez crea una clave nueva
      await db.query('SELECT restablecer_clave_tecnico($1)', [t])
      expect(await entrar('')).toEqual({ id: t, sin_clave: true })
      const lista = await uno<{ tiene_clave: boolean; bloqueado: boolean }>(
        'SELECT tiene_clave, bloqueado FROM usuarios_tecnicos() WHERE id = $1',
        [t]
      )
      expect(lista).toEqual({ tiene_clave: false, bloqueado: false })
    })
  })

  describe('033 y 035: control de equipos', () => {
    // Equipos inventados. Desde la 035 cada fila lleva su numero de fila del archivo.
    let numeroFila = 0
    const equipo = (
      codigo: string | null,
      cedula: string | null,
      extra: Record<string, unknown> = {}
    ): Record<string, unknown> => ({
      fila: ++numeroFila,
      codigo,
      responsable_cedula: cedula,
      responsable_texto: 'SUBS PEREZ JUAN',
      serial: 'S-' + codigo,
      marca: 'HP',
      modelo: 'PRODESK 400',
      ip: '10.0.0.1',
      ubicacion: 'DIRACE',
      area: 'FINANZAS',
      ...extra
    })
    const preparar = async (reparto: number, filas: unknown[]): Promise<number> =>
      (
        await uno<{ carga: number }>(
          `SELECT preparar_inventario('activos.xlsx', $1, $2, 0, 'admin', 'PC-1') AS carga`,
          [reparto, JSON.stringify(filas)]
        )
      ).carga
    const repartos = async (): Promise<number[]> =>
      (await db.query<{ id: number }>('SELECT id FROM repartos ORDER BY id LIMIT 2')).rows.map(
        (f) => f.id
      )

    it('carga el inventario: vista previa, equipos nuevos y su historial', async () => {
      const [reparto] = await repartos()
      const carga = await preparar(reparto, [
        equipo('EQ-1', cedulaConTelefono),
        equipo('EQ-2', null),
        // Una cedula que no esta en el escalafon no se guarda
        equipo('EQ-3', '1712345675')
      ])
      const vista = await uno<{ v: Record<string, number> }>(
        'SELECT vista_previa_inventario($1) AS v',
        [carga]
      )
      expect(vista.v).toMatchObject({ nuevos: 3, actualizados: 0, sinResponsable: 2 })
      await db.query('SELECT aplicar_inventario($1)', [carga])
      const fila = await uno<{ responsable_cedula: string; reparto_id: number; estado: string }>(
        `SELECT responsable_cedula, reparto_id, estado FROM equipos WHERE codigo = 'EQ-1'`
      )
      expect(fila).toEqual({
        responsable_cedula: cedulaConTelefono,
        reparto_id: reparto,
        estado: 'ACTIVO'
      })
      const { notas } = await uno<{ notas: number }>(
        `SELECT count(*)::int AS notas FROM equipos_historial h
         JOIN equipos e ON e.id = h.equipo_id WHERE e.codigo LIKE 'EQ-%'`
      )
      expect(notas).toBe(3)
      await debeFallar('SELECT vista_previa_inventario($1)', [carga], /ya se aplicó/)
    })

    it('otra carga: cambia datos y reparto, conserva el responsable asignado y avisa los que faltan', async () => {
      const [reparto, otro] = await repartos()
      // EQ-1 vuelve sin responsable, con otra IP y en otro reparto; EQ-2 y EQ-3 no vienen
      const carga = await preparar(otro, [equipo('EQ-1', null, { ip: '10.0.0.9' })])
      const { detalle } = await uno<{ detalle: string }>(
        `SELECT detalle FROM clasificar_inventario($1) WHERE codigo = 'EQ-1'`,
        [carga]
      )
      expect(detalle).toBe('ip')
      const vista = await uno<{ v: Record<string, number> }>(
        'SELECT vista_previa_inventario($1) AS v',
        [carga]
      )
      expect(vista.v).toMatchObject({ actualizados: 1, deOtroReparto: 1 })
      // Desde la 071 solo cambia de reparto si se confirma
      await db.query('SELECT aplicar_inventario($1, true)', [carga])
      const fila = await uno<{ responsable_cedula: string; reparto_id: number; ip: string }>(
        `SELECT responsable_cedula, reparto_id, ip FROM equipos WHERE codigo = 'EQ-1'`
      )
      expect(fila).toEqual({
        responsable_cedula: cedulaConTelefono,
        reparto_id: otro,
        ip: '10.0.0.9'
      })
      // Los del primer reparto que no vinieron siguen igual
      const { n } = await uno<{ n: number }>(
        `SELECT count(*)::int AS n FROM equipos WHERE reparto_id = $1 AND codigo IN ('EQ-2', 'EQ-3')`,
        [reparto]
      )
      expect(n).toBe(2)
    })

    it('asigna el responsable a mano y lo anota; no acepta una cédula fuera del escalafón', async () => {
      await debeFallar(
        `SELECT asignar_responsable((SELECT id FROM equipos WHERE codigo = 'EQ-2'), '1712345675', 'PC-1')`,
        [],
        /no consta en el escalafón/
      )
      await db.query(
        `SELECT asignar_responsable((SELECT id FROM equipos WHERE codigo = 'EQ-2'), $1, 'PC-1')`,
        [cedulaConTelefono]
      )
      const { nota } = await uno<{ nota: string }>(
        `SELECT h.nota FROM equipos_historial h JOIN equipos e ON e.id = h.equipo_id
         WHERE e.codigo = 'EQ-2' ORDER BY h.id DESC LIMIT 1`
      )
      // Desde la 041 la asignacion es un cambio de custodio, con el de antes y el de despues
      expect(nota).toMatch(/^Custodio cambiado: de .+ a .+: Asignado en Equipos sin responsable$/)
    })

    it('035: sin código del bien se reconoce por la serie y lo que el archivo no trae se conserva', async () => {
      // EQ-1 quedo en el segundo reparto con la prueba anterior
      const [, reparto] = await repartos()
      // Como un Excel de OCS: sin codigo del bien ni ubicacion, con la serie de EQ-1 y otra memoria
      const carga = await preparar(reparto, [
        {
          fila: 2,
          serial: 'S-EQ-1',
          memoria: '16 GB',
          otros: { 'Último inventario': '2026-11-10' }
        },
        // Un equipo nuevo que solo trae la MAC
        { fila: 3, mac: 'AA:BB:CC:DD:EE:01', nombre: 'PC-NUEVA' }
      ])
      const filas = (
        await db.query<{ fila: number; accion: string; codigo: string | null; detalle: string }>(
          'SELECT fila, accion, codigo, detalle FROM clasificar_inventario($1) ORDER BY fila',
          [carga]
        )
      ).rows
      expect(filas).toEqual([
        { fila: 2, accion: 'ACTUALIZADO', codigo: 'EQ-1', detalle: 'memoria; otros datos' },
        { fila: 3, accion: 'NUEVO', codigo: null, detalle: null }
      ])
      await db.query('SELECT aplicar_inventario($1)', [carga])
      const eq1 = await uno<{ ubicacion: string; memoria: string; otros: unknown; codigo: string }>(
        `SELECT codigo, ubicacion, memoria, otros FROM equipos WHERE serial = 'S-EQ-1'`
      )
      expect(eq1).toEqual({
        codigo: 'EQ-1',
        ubicacion: 'DIRACE',
        memoria: '16 GB',
        otros: { 'Último inventario': '2026-11-10' }
      })
      // Despues llega la matriz con el sticker del equipo nuevo: se reconoce por la MAC
      const otra = await preparar(reparto, [{ fila: 5, codigo: 'eq-9', mac: 'AA:BB:CC:DD:EE:01' }])
      await db.query('SELECT aplicar_inventario($1)', [otra])
      const { n } = await uno<{ n: number }>(
        `SELECT count(*)::int AS n FROM equipos WHERE mac = 'AA:BB:CC:DD:EE:01' AND codigo = 'EQ-9'`
      )
      expect(n).toBe(1)
    })

    it('035: dos filas que son el mismo equipo cuentan como una y la otra como error', async () => {
      const [reparto] = await repartos()
      const carga = await preparar(reparto, [
        { fila: 2, codigo: 'EQ-1' },
        { fila: 3, serial: 'S-EQ-1' },
        { fila: 4, codigo: 'EQ-50' },
        { fila: 5, codigo: 'EQ-50', serial: 'OTRA' }
      ])
      const vista = await uno<{ v: Record<string, number> }>(
        'SELECT vista_previa_inventario($1) AS v',
        [carga]
      )
      expect(vista.v).toMatchObject({ filasValidas: 2, filasConError: 2 })
    })

    it('036: el equipo guarda su directoría y completa la del responsable sin pisar la que tiene', async () => {
      const [reparto] = await repartos()
      const dir = await uno<{ d: number; s: number }>(
        `SELECT d.id AS d, s.id AS s FROM directorias d JOIN secciones s ON s.directoria_id = d.id
         ORDER BY d.id, s.id LIMIT 1`
      )
      const otraDir = await uno<{ d: number }>(
        'SELECT id AS d FROM directorias WHERE id <> $1 ORDER BY id LIMIT 1',
        [dir.d]
      )
      // Dos personas sin directoria; a la segunda se le pone una a mano antes
      const [p1, p2] = (
        await db.query<{ cedula: string }>(
          'SELECT cedula FROM personal WHERE directoria_id IS NULL ORDER BY cedula LIMIT 2'
        )
      ).rows.map((f) => f.cedula)
      await db.query('UPDATE personal SET directoria_id = $1 WHERE cedula = $2', [otraDir.d, p2])
      const carga = await preparar(reparto, [
        {
          fila: 2,
          codigo: 'EQ-D1',
          responsable_cedula: p1,
          directoria_id: dir.d,
          seccion_id: dir.s
        },
        {
          fila: 3,
          codigo: 'EQ-D2',
          responsable_cedula: p2,
          directoria_id: dir.d,
          seccion_id: dir.s
        },
        // Una seccion que no es de esa directoria no se toma
        { fila: 4, codigo: 'EQ-D3', directoria_id: otraDir.d, seccion_id: dir.s }
      ])
      const vista = await uno<{ v: Record<string, number> }>(
        'SELECT vista_previa_inventario($1) AS v',
        [carga]
      )
      expect(vista.v).toMatchObject({ conDirectoria: 3, completanDirectoria: 1 })
      await db.query('SELECT aplicar_inventario($1)', [carga])
      const personas = (
        await db.query<{ cedula: string; directoria_id: number; seccion_id: number | null }>(
          'SELECT cedula, directoria_id, seccion_id FROM personal WHERE cedula = ANY ($1) ORDER BY cedula',
          [[p1, p2]]
        )
      ).rows
      expect(personas).toEqual([
        { cedula: p1, directoria_id: dir.d, seccion_id: dir.s },
        { cedula: p2, directoria_id: otraDir.d, seccion_id: null }
      ])
      const eq3 = await uno<{ directoria_id: number; seccion_id: number | null }>(
        `SELECT directoria_id, seccion_id FROM equipos WHERE codigo = 'EQ-D3'`
      )
      expect(eq3).toEqual({ directoria_id: otraDir.d, seccion_id: null })
    })

    it('037: registra un equipo desde Altas a nombre del solicitante, sin repetir el código', async () => {
      const { id } = await uno<{ id: number }>(`SELECT registrar_equipo($1, $2, 'PC-1') AS id`, [
        cedulaConTelefono,
        JSON.stringify({
          codigo: ' fae-nuevo-1 ',
          tipo: 'laptop',
          propiedad: 'personal',
          procesador: 'Core i5',
          memoria: '8 GB'
        })
      ])
      const eq = await uno<Record<string, unknown>>(
        `SELECT e.codigo, e.tipo, e.propiedad, e.memoria, e.responsable_cedula,
                e.reparto_id = p.reparto_id AS mismo_reparto,
                (SELECT nota FROM equipos_historial WHERE equipo_id = e.id) AS nota
         FROM equipos e JOIN personal p ON p.cedula = e.responsable_cedula WHERE e.id = $1`,
        [id]
      )
      expect(eq).toEqual({
        codigo: 'FAE-NUEVO-1',
        tipo: 'LAPTOP',
        propiedad: 'PERSONAL',
        memoria: '8 GB',
        responsable_cedula: cedulaConTelefono,
        mismo_reparto: true,
        nota: 'Registrado desde Altas: no estaba en el inventario'
      })
      await debeFallar(
        `SELECT registrar_equipo($1, '{"codigo": "FAE-NUEVO-1"}', 'PC-1')`,
        [cedulaConTelefono],
        /ya es de otro equipo/
      )
      await debeFallar(`SELECT registrar_equipo('1712345675', '{}', 'PC-1')`, [], /no consta/)
    })

    describe('071: el parque de cualquier reparto', () => {
      interface Fila {
        accion: string
        detalle: string | null
        otro_reparto: string | null
        custodio_distinto: string | null
        de_baja: boolean
      }
      const clasificar = async (carga: number): Promise<Fila[]> =>
        (
          await db.query<Fila>(
            `SELECT accion, detalle, otro_reparto, custodio_distinto, de_baja
             FROM clasificar_inventario($1) ORDER BY fila`,
            [carga]
          )
        ).rows
      const aplicar = async (carga: number, mover = false): Promise<Record<string, number>> =>
        (
          await uno<{ v: Record<string, number> }>('SELECT aplicar_inventario($1, $2) AS v', [
            carga,
            mover
          ])
        ).v
      const leer = (serial: string): Promise<Record<string, unknown>> =>
        uno('SELECT e.*, situacion_equipo(e) AS situacion FROM equipos e WHERE serial = $1', [
          serial
        ])
      let nuevo: number

      it('crea un reparto sin repetirlo, y sus tickets salen con sus siglas', async () => {
        const crear = async (nombre: string): Promise<number> =>
          (await uno<{ id: number }>('SELECT crear_reparto($1) AS id', [nombre])).id
        nuevo = await crear('  prueba   uno ')
        expect(await crear('PRUEBA UNO')).toBe(nuevo)
        await debeFallar(`SELECT crear_reparto('  ')`, [], /siglas/)
        const t = await uno<{ numero: number; sigla: string }>(
          `SELECT numero, sigla FROM reservar_ticket_del_anio('PC-1', $1)`,
          [nuevo]
        )
        expect(t).toEqual({ numero: 1, sigla: 'PRUEBA UNO' })
      })

      it('guarda lo que trae OCS y anota el INGRESO; sin TAG queda sin custodio', async () => {
        const carga = await preparar(nuevo, [
          {
            fila: 2,
            serial: 'OCS-1',
            nombre: 'PC-OCS-1',
            mac: 'AA:BB:CC:00:00:01',
            ip: '10.9.0.1',
            usuario: 'jperez',
            tag_ocs: cedulaConTelefono,
            responsable_cedula: cedulaConTelefono
          },
          { fila: 3, serial: 'OCS-2', nombre: 'PC-OCS-2', ip: '10.9.0.2', usuario: 'HP' },
          // Datos que la tabla no aceptaria: quedan vacios y la carga sigue
          { fila: 4, serial: 'OCS-3', tag_ocs: '123', correo: 'nada', conexion: 'OTRA' }
        ])
        expect(await aplicar(carga)).toMatchObject({ nuevos: 3, sinResponsable: 2 })
        expect(await leer('OCS-1')).toMatchObject({
          reparto_id: nuevo,
          usuario: 'jperez',
          tag_ocs: cedulaConTelefono,
          responsable_cedula: cedulaConTelefono,
          propiedad: 'INSTITUCIONAL',
          situacion: 'CON RESPONSABLE'
        })
        expect(await leer('OCS-2')).toMatchObject({
          usuario: 'HP',
          responsable_texto: null,
          situacion: 'SIN CUSTODIO'
        })
        expect(await leer('OCS-3')).toMatchObject({ tag_ocs: null, correo: null, conexion: null })
        const { rows } = await db.query(
          `SELECT m.tipo, m.a_cedula, m.usuario, m.motivo FROM equipos_movimientos m
           JOIN equipos e ON e.id = m.equipo_id WHERE e.serial LIKE 'OCS-%' ORDER BY e.serial`
        )
        expect(rows).toHaveLength(3)
        expect(rows[0]).toEqual({
          tipo: 'INGRESO',
          a_cedula: cedulaConTelefono,
          usuario: 'admin',
          motivo: 'Carga de inventario: activos.xlsx'
        })
      })

      it('una segunda carga parcial no borra nada; el mismo archivo no cambia nada', async () => {
        await aplicar(await preparar(nuevo, [{ fila: 2, serial: 'OCS-1', memoria: '16 GB' }]))
        expect(await leer('OCS-1')).toMatchObject({
          memoria: '16 GB',
          usuario: 'jperez',
          ip: '10.9.0.1',
          tag_ocs: cedulaConTelefono
        })
        const otra = await preparar(nuevo, [{ fila: 2, serial: 'OCS-1', memoria: '16 GB' }])
        expect((await clasificar(otra))[0]).toMatchObject({ accion: 'SIN CAMBIOS', detalle: null })
      })

      it('conserva el custodio que ya tiene y muestra la diferencia; al que no tiene se lo pone', async () => {
        const carga = await preparar(nuevo, [
          { fila: 2, serial: 'OCS-1', responsable_cedula: cedulaSinTelefono, ip: '10.9.0.11' },
          { fila: 3, serial: 'OCS-2', responsable_cedula: cedulaSinTelefono }
        ])
        const [uno1, dos] = await clasificar(carga)
        expect(uno1).toMatchObject({ accion: 'ACTUALIZADO', detalle: 'ip' })
        expect(uno1.custodio_distinto).toBeTruthy()
        expect(dos).toMatchObject({ detalle: 'responsable', custodio_distinto: null })
        expect(await aplicar(carga)).toMatchObject({ custodioDistinto: 1 })
        expect(await leer('OCS-1')).toMatchObject({
          responsable_cedula: cedulaConTelefono,
          ip: '10.9.0.11'
        })
        expect(await leer('OCS-2')).toMatchObject({ responsable_cedula: cedulaSinTelefono })
        const { tipo } = await uno<{ tipo: string }>(
          `SELECT m.tipo FROM equipos_movimientos m JOIN equipos e ON e.id = m.equipo_id
           WHERE e.serial = 'OCS-2' ORDER BY m.id DESC LIMIT 1`
        )
        expect(tipo).toBe('CAMBIO DE CUSTODIO')
      })

      it('un equipo en la bodega sigue ahí y uno dado de baja no se toca', async () => {
        const mover = (serial: string, tipo: string): Promise<unknown> =>
          db.query(
            `SELECT mover_equipo((SELECT id FROM equipos WHERE serial = $1), $2, NULL, 'Prueba', 'ADMIN', 'PC-1')`,
            [serial, tipo]
          )
        await mover('OCS-2', 'A BODEGA')
        await mover('OCS-3', 'BAJA')
        const carga = await preparar(nuevo, [
          { fila: 2, serial: 'OCS-2', responsable_cedula: cedulaConTelefono, memoria: '4 GB' },
          { fila: 3, serial: 'OCS-3', responsable_cedula: cedulaConTelefono, memoria: '4 GB' }
        ])
        expect(await aplicar(carga)).toMatchObject({ actualizados: 1, sinCambios: 1, deBaja: 1 })
        expect(await leer('OCS-2')).toMatchObject({ situacion: 'EN BODEGA', memoria: '4 GB' })
        expect(await leer('OCS-3')).toMatchObject({ situacion: 'BAJA', memoria: null })
      })

      it('un equipo de otro reparto se actualiza, y solo se mueve si se confirma', async () => {
        const [otro] = await repartos()
        const filas = [{ fila: 2, serial: 'OCS-1', memoria: '32 GB' }]
        const carga = await preparar(otro, filas)
        expect((await clasificar(carga))[0].otro_reparto).toBe('PRUEBA UNO')
        await aplicar(carga)
        expect(await leer('OCS-1')).toMatchObject({ reparto_id: nuevo, memoria: '32 GB' })
        // Ya sin datos que cambiar: moverlo tambien cuenta como actualizado
        expect(await aplicar(await preparar(otro, filas), true)).toMatchObject({
          actualizados: 1,
          sinCambios: 0
        })
        expect(await leer('OCS-1')).toMatchObject({ reparto_id: otro })
        await aplicar(await preparar(nuevo, filas), true)
      })

      it('la misma IP o nombre con otra serie es otro equipo; la MAC se reconoce con guiones', async () => {
        await db.query(`UPDATE equipos SET mac = 'AA-BB-CC-00-00-01' WHERE serial = 'OCS-1'`)
        const carga = await preparar(nuevo, [
          { fila: 2, serial: 'OCS-9', nombre: 'PC-OCS-1', ip: '10.9.0.11' },
          { fila: 3, mac: 'AA:BB:CC:00:00:01', sistema: 'Windows 11' },
          // Solo el nombre: es el que ya estaba
          { fila: 4, nombre: 'PC-OCS-2', sistema: 'Windows 10' }
        ])
        expect((await clasificar(carga)).map((f) => f.accion)).toEqual([
          'NUEVO',
          'ACTUALIZADO',
          'ACTUALIZADO'
        ])
        await aplicar(carga)
        expect(await leer('OCS-1')).toMatchObject({ nombre: 'PC-OCS-1', sistema: 'Windows 11' })
      })

      it('dos PCs distintas con la IP de un equipo sin serie: una es ese equipo y la otra es nueva', async () => {
        await aplicar(await preparar(nuevo, [{ fila: 2, ip: '10.9.0.50' }]))
        const carga = await preparar(nuevo, [
          { fila: 2, serial: 'IP-A', ip: '10.9.0.50' },
          { fila: 3, serial: 'IP-B', ip: '10.9.0.50' }
        ])
        expect((await clasificar(carga)).map((f) => f.accion)).toEqual(['ACTUALIZADO', 'NUEVO'])
      })

      it('corregir la ficha no borra el TAG', async () => {
        await db.query(
          `SELECT editar_equipo(e.id, jsonb_build_object('serial', e.serial, 'nombre', 'PC-CORREGIDA',
             'reparto_id', e.reparto_id), 'ADMIN', 'PC-1') FROM equipos e WHERE serial = 'OCS-1'`
        )
        expect(await leer('OCS-1')).toMatchObject({
          nombre: 'PC-CORREGIDA',
          tag_ocs: cedulaConTelefono
        })
      })

      it('el formato de OCS Inventory ya viene guardado', async () => {
        const { mapeo } = await uno<{ mapeo: Record<string, string> }>(
          `SELECT mapeo FROM formatos_inventario WHERE nombre = 'OCS Inventory'`
        )
        expect(mapeo).toMatchObject({ tag: 'TAG', usuario: 'USERID', serial: 'SSN' })
      })
    })

    it('035: guarda los formatos de archivo y reemplaza el que tiene el mismo nombre', async () => {
      await db.query(`SELECT guardar_formato_inventario('OCS', '{"serial": "SSN"}')`)
      await db.query(`SELECT guardar_formato_inventario('OCS', '{"serial": "NUMERODESERIE"}')`)
      const { mapeo } = await uno<{ mapeo: unknown }>(
        `SELECT mapeo FROM formatos_inventario WHERE nombre = 'OCS'`
      )
      expect(mapeo).toEqual({ serial: 'NUMERODESERIE' })
      await debeFallar(`SELECT guardar_formato_inventario(' ', '{"serial": "SSN"}')`, [], /nombre/)
      await debeFallar(`SELECT guardar_formato_inventario('X', '{}')`, [], /ninguna columna/)
    })
  })

  describe('034: numeración por año', () => {
    it('el número del año se aparta al generar y el ticket lo conserva', async () => {
      const a = await uno<{ id: number; anio: number; numero: number }>(
        `SELECT * FROM reservar_ticket_del_anio('PC-1', (SELECT min(id) FROM repartos))`
      )
      const b = await uno<{ id: number; anio: number; numero: number }>(
        `SELECT * FROM reservar_ticket_del_anio('PC-2', (SELECT min(id) FROM repartos))`
      )
      const { hoy } = await uno<{ hoy: number }>(
        'SELECT extract(year FROM hoy_ecuador())::int AS hoy'
      )
      expect(a.anio).toBe(hoy)
      expect(b.numero).toBe(a.numero + 1)
      await db.query(`SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Sin red', 'PC-2')`, [
        b.id,
        cedulaConTelefono
      ])
      const t = await uno<{ anio: number; numero: number }>(
        'SELECT anio, numero FROM tickets WHERE id = $1',
        [b.id]
      )
      expect(t).toEqual({ anio: b.anio, numero: b.numero })
    })

    it('cada año empieza en 1 y el número no se puede cambiar', async () => {
      const uno1 = await uno<{ n: number }>(
        'SELECT siguiente_numero_anual((SELECT min(id) FROM repartos), 2099::smallint) AS n'
      )
      const uno2 = await uno<{ n: number }>(
        'SELECT siguiente_numero_anual((SELECT min(id) FROM repartos), 2099::smallint) AS n'
      )
      expect([uno1.n, uno2.n]).toEqual([1, 2])
      const { id } = await uno<{ id: number }>(
        `INSERT INTO tickets (cedula, telefono, descripcion, pc_registro)
         VALUES ($1, '0991234567', 'Prueba', 'PC-1') RETURNING id`,
        [cedulaConTelefono]
      )
      await debeFallar(
        'UPDATE tickets SET numero = numero + 1000 WHERE id = $1',
        [id],
        /no se puede cambiar/
      )
    })
  })

  describe('038: Modificación corrige la categoría', () => {
    const categoria = async (nombre: string): Promise<number> =>
      (await uno<{ id: number }>('SELECT id FROM categorias WHERE nombre = $1', [nombre])).id
    const solucionado = async (): Promise<number> => {
      const id = await nuevoTicket()
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        id,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET estado_id = 5, categoria_id = $2, falla_encontrada = 'Sin señal',
                            solucion = 'Se reinició el módem'
         WHERE id = $1`,
        [id, await categoria('Red y Conectividad')]
      )
      return id
    }

    it('corrige la categoría de un solucionado y queda la anterior y la nueva en el historial', async () => {
      const id = await solucionado()
      const red = await categoria('Red y Conectividad')
      const electronica = await categoria('Equipos de Cómputo')
      await db.query('UPDATE tickets SET categoria_id = $2 WHERE id = $1', [id, electronica])
      const fila = await uno<{
        categoria_id: number
        nota: string
        cambios: Record<string, { antes: number; despues: number }>
      }>(
        `SELECT t.categoria_id, h.nota, h.cambios
         FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id
         WHERE t.id = $1 ORDER BY h.id DESC LIMIT 1`,
        [id]
      )
      expect(fila.categoria_id).toBe(electronica)
      expect(fila.nota).toBe('Categoría corregida')
      expect(fila.cambios.categoria_id).toEqual({ antes: red, despues: electronica })
    })

    it('a un ticket abierto se le pone la categoría, pero solo una vigente', async () => {
      const id = await nuevoTicket()
      const modems = await categoria('Software y Sistemas')
      await debeFallar(
        'UPDATE tickets SET categoria_id = $2 WHERE id = $1',
        [id, await categoria('Mantenimiento')],
        /categorías vigentes/
      )
      await db.query('UPDATE tickets SET categoria_id = $2 WHERE id = $1', [id, modems])
      const fila = await uno<{ estado_id: number; categoria_id: number; nota: string }>(
        `SELECT t.estado_id, t.categoria_id, h.nota
         FROM tickets t JOIN ticket_historial h ON h.ticket_id = t.id
         WHERE t.id = $1 ORDER BY h.id DESC LIMIT 1`,
        [id]
      )
      expect(fila).toEqual({ estado_id: 1, categoria_id: modems, nota: 'Categoría corregida' })
    })

    it('corrige la categoría y el trabajo a la vez, pero no deja una categoría desactivada', async () => {
      const id = await solucionado()
      await db.query(
        `UPDATE tickets SET categoria_id = $2, solucion = 'Se cambió el módem' WHERE id = $1`,
        [id, await categoria('Equipos de Cómputo')]
      )
      const { nota } = await uno<{ nota: string }>(
        'SELECT nota FROM ticket_historial WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1',
        [id]
      )
      expect(nota).toBe('Trabajo realizado y categoría corregidos')
      await debeFallar(
        'UPDATE tickets SET categoria_id = $2 WHERE id = $1',
        [id, await categoria('Mantenimiento')],
        /categorías vigentes/
      )
      await debeFallar(
        `UPDATE tickets SET categoria_id = $2, falla_encontrada = 'Otra' WHERE id = $1`,
        [id, await categoria('Red y Conectividad')],
        /ya está cerrado \(SOLUCIONADO\)/
      )
    })
  })

  describe('039: Modificación corrige si dejó el equipo en TICs', () => {
    const ultimaNota = async (id: number): Promise<string> =>
      (
        await uno<{ nota: string }>(
          'SELECT nota FROM ticket_historial WHERE ticket_id = $1 ORDER BY id DESC LIMIT 1',
          [id]
        )
      ).nota

    it('marca que sí dejó el equipo: la fecha la pone la base y queda en el historial', async () => {
      const id = await nuevoTicket()
      await db.query(
        `UPDATE tickets SET equipo_recibido_en = '2000-01-01', equipo_entregado_por = 'PERSONA DE PRUEBA',
                            equipo_marca_modelo = 'HP ProDesk'
         WHERE id = $1`,
        [id]
      )
      const { reciente } = await uno<{ reciente: boolean }>(
        `SELECT equipo_recibido_en > now() - interval '1 minute' AS reciente FROM tickets WHERE id = $1`,
        [id]
      )
      expect(reciente).toBe(true)
      expect(await ultimaNota(id)).toBe('Equipo recibido en TICs')
    })

    it('quita el equipo marcado por error y el historial lo dice', async () => {
      const id = await nuevoTicket()
      await db.query(
        `UPDATE tickets SET equipo_recibido_en = now(), equipo_entregado_por = 'PERSONA DE PRUEBA'
         WHERE id = $1`,
        [id]
      )
      await db.query('UPDATE tickets SET estado_id = 2, tecnico_id = $2 WHERE id = $1', [
        id,
        tecnico
      ])
      await db.query(
        `UPDATE tickets SET equipo_recibido_en = NULL, equipo_entregado_por = NULL,
                            equipo_entregado_cedula = NULL, equipo_marca_modelo = NULL
         WHERE id = $1`,
        [id]
      )
      const fila = await uno<{ equipo_recibido_en: Date | null; estado_id: number }>(
        'SELECT equipo_recibido_en, estado_id FROM tickets WHERE id = $1',
        [id]
      )
      expect(fila).toEqual({ equipo_recibido_en: null, estado_id: 2 })
      expect(await ultimaNota(id)).toBe('Corregido: no dejó el equipo en TICs')
    })
  })

  it('040: PENDIENTE se llama ESPERANDO ATENCIÓN y EN PROCESO se llama SIENDO ATENDIDO', async () => {
    const { nombres } = await uno<{ nombres: string[] }>(
      'SELECT array_agg(nombre ORDER BY id) AS nombres FROM estados WHERE id IN (1, 2)'
    )
    expect(nombres).toEqual(['ESPERANDO ATENCIÓN', 'SIENDO ATENDIDO'])
  })

  describe('041: panel de equipos', () => {
    const reparto = async (): Promise<number> =>
      (await uno<{ id: number }>('SELECT id FROM repartos ORDER BY id LIMIT 1')).id
    const ver = async (id: number): Promise<{ custodio: string | null; situacion: string }> =>
      uno(
        `SELECT custodio_equipo(e) AS custodio, situacion_equipo(e) AS situacion
         FROM equipos e WHERE e.id = $1`,
        [id]
      )
    const mover = (
      id: number,
      tipo: string,
      custodio: unknown,
      motivo: string | null
    ): Promise<{ mov: number }> =>
      uno<{ mov: number }>(`SELECT mover_equipo($1, $2, $3, $4, 'TÉCNICO UNO', 'PC-1') AS mov`, [
        id,
        tipo,
        custodio === null ? null : JSON.stringify(custodio),
        motivo
      ])

    it('ingresa un equipo a cargo de una persona escrita a mano, sin escalafón', async () => {
      const { id } = await uno<{ id: number }>(
        `SELECT ingresar_equipo($1, '{"nombre": " sgos.  perez juan "}', NULL, 'TÉCNICO UNO', 'PC-1') AS id`,
        [JSON.stringify({ codigo: 'PANEL-1', tipo: 'laptop', reparto_id: await reparto() })]
      )
      expect(await ver(id)).toEqual({ custodio: 'SGOS. PEREZ JUAN', situacion: 'CON RESPONSABLE' })
      const mov = await uno<Record<string, unknown>>(
        `SELECT tipo, de_custodio, a_custodio, usuario FROM equipos_movimientos WHERE equipo_id = $1`,
        [id]
      )
      expect(mov).toEqual({
        tipo: 'INGRESO',
        de_custodio: null,
        a_custodio: 'SGOS. PEREZ JUAN',
        usuario: 'TÉCNICO UNO'
      })
    })

    // Desde la 043 ya no se pide codigo o serie: todo equipo tiene su codigo TIC
    it('pide reparto si el custodio no es del escalafón, y no repite código ni serie', async () => {
      const r = await reparto()
      await debeFallar(
        `SELECT ingresar_equipo('{"serial": "S-SIN-REPARTO"}', '{"nombre": "X"}', NULL, 'T', 'PC')`,
        [],
        /reparto/
      )
      await db.query(`SELECT ingresar_equipo($1, '{"nombre": "X"}', NULL, 'T', 'PC')`, [
        JSON.stringify({ codigo: 'PANEL-2', serial: 's-panel-2', reparto_id: r })
      ])
      await debeFallar(
        `SELECT ingresar_equipo($1, '{"nombre": "X"}', NULL, 'T', 'PC')`,
        [JSON.stringify({ codigo: 'panel-2', reparto_id: r })],
        /ya es de otro equipo/
      )
      await debeFallar(
        `SELECT ingresar_equipo($1, '{"nombre": "X"}', NULL, 'T', 'PC')`,
        [JSON.stringify({ serial: 'S-PANEL-2', reparto_id: r })],
        /serie S-PANEL-2 ya es de otro/
      )
      await debeFallar(
        `SELECT ingresar_equipo($1, '{"nombre": "X", "ubicacion_id": 1}', NULL, 'T', 'PC')`,
        [JSON.stringify({ codigo: 'PANEL-3', reparto_id: r })],
        /un solo custodio/
      )
    })

    it('cambia de custodio a una persona del escalafón, a la bodega y a otro lugar, con el custodio de antes', async () => {
      const { id } = await uno<{ id: number }>(
        `SELECT ingresar_equipo($1, '{"nombre": "CABO LOPEZ"}', NULL, 'T', 'PC') AS id`,
        [JSON.stringify({ codigo: 'PANEL-4', reparto_id: await reparto() })]
      )
      await debeFallar(
        `SELECT mover_equipo($1, 'CAMBIO DE CUSTODIO', $2, NULL, 'T', 'PC')`,
        [id, JSON.stringify({ cedula: cedulaConTelefono })],
        /motivo/
      )
      await mover(id, 'CAMBIO DE CUSTODIO', { cedula: cedulaConTelefono }, 'Pase de unidad')
      const eq = await uno<{ responsable_cedula: string; mismo_reparto: boolean }>(
        `SELECT e.responsable_cedula, e.reparto_id = p.reparto_id AS mismo_reparto
         FROM equipos e JOIN personal p ON p.cedula = e.responsable_cedula WHERE e.id = $1`,
        [id]
      )
      expect(eq).toEqual({ responsable_cedula: cedulaConTelefono, mismo_reparto: true })
      await debeFallar(
        `SELECT mover_equipo($1, 'CAMBIO DE CUSTODIO', $2, 'otra vez', 'T', 'PC')`,
        [id, JSON.stringify({ cedula: cedulaConTelefono })],
        /ya es el custodio/
      )

      await mover(id, 'A BODEGA', null, null)
      expect(await ver(id)).toEqual({ custodio: 'BODEGA TICS', situacion: 'EN BODEGA' })
      await debeFallar(
        `SELECT mover_equipo($1, 'A BODEGA', NULL, NULL, 'T', 'PC')`,
        [id],
        /ya está en la bodega/
      )

      const { lugar } = await uno<{ lugar: number }>(
        `SELECT agregar_ubicacion(' sala  de reuniones ') AS lugar`
      )
      expect(await uno(`SELECT agregar_ubicacion('SALA DE REUNIONES') AS lugar`)).toEqual({ lugar })
      await mover(id, 'CAMBIO DE CUSTODIO', { ubicacion_id: lugar }, 'Equipo de la sala')
      expect(await ver(id)).toEqual({ custodio: 'SALA DE REUNIONES', situacion: 'CON RESPONSABLE' })

      const movs = await db.query(
        `SELECT tipo, de_cedula, a_custodio FROM equipos_movimientos WHERE equipo_id = $1 ORDER BY id`,
        [id]
      )
      expect(movs.rows.map((m) => [m.tipo, m.de_cedula, m.a_custodio])).toEqual([
        ['INGRESO', null, 'CABO LOPEZ'],
        ['CAMBIO DE CUSTODIO', null, expect.stringContaining(' ')],
        ['A BODEGA', cedulaConTelefono, 'BODEGA TICS'],
        ['CAMBIO DE CUSTODIO', null, 'SALA DE REUNIONES']
      ])
      const { notas } = await uno<{ notas: number }>(
        'SELECT count(*)::int AS notas FROM equipos_historial WHERE equipo_id = $1',
        [id]
      )
      expect(notas).toBe(4)
    })

    it('reparación y baja: en reparación no cambia de custodio; dado de baja ya no se mueve', async () => {
      const { id } = await uno<{ id: number }>(
        `SELECT ingresar_equipo($1, '{"nombre": "CABO RUIZ"}', NULL, 'T', 'PC') AS id`,
        [JSON.stringify({ codigo: 'PANEL-5', reparto_id: await reparto() })]
      )
      await mover(id, 'A REPARACIÓN', null, 'No enciende')
      expect(await ver(id)).toEqual({ custodio: 'CABO RUIZ', situacion: 'EN REPARACIÓN' })
      await debeFallar(
        `SELECT mover_equipo($1, 'CAMBIO DE CUSTODIO', '{"nombre": "OTRO"}', 'x', 'T', 'PC')`,
        [id],
        /en reparación/
      )
      await mover(id, 'REPARADO', null, null)
      expect(await ver(id)).toEqual({ custodio: 'CABO RUIZ', situacion: 'CON RESPONSABLE' })
      await debeFallar(
        `SELECT mover_equipo($1, 'BAJA', NULL, ' ', 'T', 'PC')`,
        [id],
        /motivo de la baja/
      )
      await mover(id, 'BAJA', null, 'Placa quemada')
      expect((await ver(id)).situacion).toBe('BAJA')
      await debeFallar(
        `SELECT mover_equipo($1, 'A BODEGA', NULL, NULL, 'T', 'PC')`,
        [id],
        /dado de baja/
      )
    })

    it('Equipos sin responsable y Altas también anotan su movimiento', async () => {
      const { id } = await uno<{ id: number }>(
        `SELECT registrar_equipo($1, '{"codigo": "PANEL-ALTAS"}', 'PC-1') AS id`,
        [cedulaConTelefono]
      )
      const mov = await uno<Record<string, unknown>>(
        `SELECT tipo, a_cedula, usuario FROM equipos_movimientos WHERE equipo_id = $1`,
        [id]
      )
      expect(mov).toEqual({ tipo: 'INGRESO', a_cedula: cedulaConTelefono, usuario: 'ALTAS' })

      const { otro } = await uno<{ otro: number }>(
        `SELECT ingresar_equipo($1, '{"nombre": "SIN ESCALAFON"}', NULL, 'T', 'PC') AS otro`,
        [JSON.stringify({ codigo: 'PANEL-6', reparto_id: await reparto() })]
      )
      await db.query(`SELECT asignar_responsable($1, $2, 'PC-1')`, [otro, cedulaConTelefono])
      const asignado = await uno<Record<string, unknown>>(
        `SELECT tipo, de_custodio, a_cedula FROM equipos_movimientos
         WHERE equipo_id = $1 ORDER BY id DESC LIMIT 1`,
        [otro]
      )
      expect(asignado).toEqual({
        tipo: 'CAMBIO DE CUSTODIO',
        de_custodio: 'SIN ESCALAFON',
        a_cedula: cedulaConTelefono
      })
    })
  })

  describe('042: ficha del equipo', () => {
    let id: number
    const ficha = (extra: Record<string, unknown> = {}): string =>
      JSON.stringify({
        codigo: 'FICHA-1',
        nombre: 'pc-finanzas-01',
        usuario: 'jperez',
        correo: ' JPerez@FAE.mil.ec ',
        marca: 'hp',
        mac: 'aa:bb:cc:dd:ee:ff',
        ip: '10.0.0.5',
        almacenamiento: '500 GB',
        memoria: '8 GB',
        procesador: 'Core i5',
        ...extra
      })

    it('ingresa el equipo con usuario y correo; el correo debe ser válido', async () => {
      const r = (await uno<{ id: number }>('SELECT id FROM repartos ORDER BY id LIMIT 1')).id
      id = (
        await uno<{ id: number }>(
          `SELECT ingresar_equipo($1, '{"nombre": "CABO SOLIS"}', NULL, 'T', 'PC') AS id`,
          [ficha({ reparto_id: r })]
        )
      ).id
      const eq = await uno<Record<string, unknown>>(
        'SELECT nombre, usuario, correo, marca, mac FROM equipos WHERE id = $1',
        [id]
      )
      expect(eq).toEqual({
        nombre: 'PC-FINANZAS-01',
        usuario: 'jperez',
        correo: 'jperez@fae.mil.ec',
        marca: 'HP',
        mac: 'AA:BB:CC:DD:EE:FF'
      })
      await debeFallar(
        `SELECT ingresar_equipo($1, '{"nombre": "X"}', NULL, 'T', 'PC')`,
        [ficha({ codigo: 'FICHA-2', correo: 'no es correo', reparto_id: r })],
        /correo no es correo no es válido/
      )
    })

    it('corrige la ficha y anota el antes y el después; sin cambios no anota nada', async () => {
      const r = (
        await uno<{ reparto_id: number }>('SELECT reparto_id FROM equipos WHERE id = $1', [id])
      ).reparto_id
      const notas = async (): Promise<number> =>
        (
          await uno<{ n: number }>(
            'SELECT count(*)::int AS n FROM equipos_historial WHERE equipo_id = $1',
            [id]
          )
        ).n
      const antes = await notas()
      await db.query(`SELECT editar_equipo($1, $2, 'TÉCNICO UNO', 'PC-1')`, [
        id,
        ficha({ reparto_id: r, ip: '10.0.0.9', memoria: '16 GB' })
      ])
      const h = await uno<{ nota: string; cambios: Record<string, unknown> }>(
        'SELECT nota, cambios FROM equipos_historial WHERE equipo_id = $1 ORDER BY id DESC LIMIT 1',
        [id]
      )
      expect(h).toEqual({
        nota: 'Datos corregidos por TÉCNICO UNO: ip, memoria',
        cambios: {
          ip: { antes: '10.0.0.5', despues: '10.0.0.9' },
          memoria: { antes: '8 GB', despues: '16 GB' }
        }
      })
      await db.query(`SELECT editar_equipo($1, $2, 'TÉCNICO UNO', 'PC-1')`, [
        id,
        ficha({ reparto_id: r, ip: '10.0.0.9', memoria: '16 GB' })
      ])
      expect(await notas()).toBe(antes + 1)
    })
  })

  describe('043: código TIC, conexión y Directorio Activo', () => {
    const reparto = async (): Promise<number> =>
      (await uno<{ id: number }>('SELECT id FROM repartos ORDER BY id LIMIT 1')).id

    it('cada equipo recibe su código TIC correlativo, sin código del bien ni serie', async () => {
      const r = await reparto()
      const ingresar = async (datos: Record<string, unknown>): Promise<string> => {
        const { id } = await uno<{ id: number }>(
          `SELECT ingresar_equipo($1, '{"nombre": "CABO TIC"}', NULL, 'T', 'PC') AS id`,
          [JSON.stringify({ reparto_id: r, ...datos })]
        )
        return (await uno<{ c: string }>('SELECT codigo_tic AS c FROM equipos WHERE id = $1', [id]))
          .c
      }
      const a = await ingresar({ tipo: 'ESCRITORIO' })
      const b = await ingresar({ conexion: 'wifi', directorio_activo: 'agregado' })
      expect(a).toMatch(/^TIC-\d{5}$/)
      expect(Number(b.slice(4))).toBe(Number(a.slice(4)) + 1)
      const eq = await uno<Record<string, unknown>>(
        'SELECT codigo, serial, conexion, directorio_activo FROM equipos WHERE codigo_tic = $1',
        [b]
      )
      expect(eq).toEqual({
        codigo: null,
        serial: null,
        conexion: 'WIFI',
        directorio_activo: 'AGREGADO'
      })
      await debeFallar(
        `SELECT ingresar_equipo($1, '{"nombre": "X"}', NULL, 'T', 'PC')`,
        [JSON.stringify({ reparto_id: r, conexion: 'FIBRA' })],
        /La conexión debe ser CABLE, WIFI, SIN RED/
      )
    })

    it('el código TIC no se puede cambiar ni repetir', async () => {
      const { codigo_tic: c } = await uno<{ codigo_tic: string }>(
        'SELECT codigo_tic FROM equipos ORDER BY id LIMIT 1'
      )
      await debeFallar(
        `UPDATE equipos SET codigo_tic = 'TIC-99999' WHERE codigo_tic = $1`,
        [c],
        /no se puede cambiar/
      )
      const { n } = await uno<{ n: number }>(
        'SELECT count(*)::int - count(DISTINCT codigo_tic)::int AS n FROM equipos'
      )
      expect(n).toBe(0)
    })
  })

  describe('045: TAG del OCS Inventory y correo de la persona', () => {
    it('guarda el TAG como cédula (le devuelve el cero de adelante) y rechaza lo que no es', async () => {
      const r = (await uno<{ id: number }>('SELECT id FROM repartos ORDER BY id LIMIT 1')).id
      const { id } = await uno<{ id: number }>(
        `SELECT ingresar_equipo($1, '{"nombre": "CABO TAG"}', NULL, 'T', 'PC') AS id`,
        [JSON.stringify({ reparto_id: r, tag: ' 912345675 ' })]
      )
      expect(
        await uno<{ tag_ocs: string }>('SELECT tag_ocs FROM equipos WHERE id = $1', [id])
      ).toEqual({ tag_ocs: '0912345675' })
      await debeFallar(
        `SELECT ingresar_equipo($1, '{"nombre": "X"}', NULL, 'T', 'PC')`,
        [JSON.stringify({ reparto_id: r, tag: 'PC-01' })],
        /TAG PC-01 no es una cédula/
      )
    })

    it('el correo de la persona se guarda en minúsculas, se anota y rechaza uno mal escrito', async () => {
      expect(
        await uno<{ cambio: boolean }>(
          `SELECT guardar_correo($1, ' Persona.Prueba@FAE.mil.ec ', 'PC-1') AS cambio`,
          [cedulaConTelefono]
        )
      ).toEqual({ cambio: true })
      expect(
        await uno<{ correo: string }>('SELECT correo FROM personal WHERE cedula = $1', [
          cedulaConTelefono
        ])
      ).toEqual({ correo: 'persona.prueba@fae.mil.ec' })
      expect(
        await uno<{ cambio: boolean }>(
          `SELECT guardar_correo($1, 'persona.prueba@fae.mil.ec', 'PC-1') AS cambio`,
          [cedulaConTelefono]
        )
      ).toEqual({ cambio: false })
      const { n } = await uno<{ n: number }>(
        `SELECT count(*)::int AS n FROM personal_historial WHERE cedula = $1 AND dato = 'correo'`,
        [cedulaConTelefono]
      )
      expect(n).toBe(1)
      await debeFallar(
        `SELECT guardar_correo($1, 'no es correo', 'PC-1')`,
        [cedulaConTelefono],
        /no es válido/
      )
    })
  })

  describe('046: número de los informes técnicos', () => {
    const emitir = async (anio: number, codigo = 'fa-ji-h'): Promise<number> =>
      (
        await uno<{ n: number }>(
          "SELECT emitir_informe_tecnico($1::smallint, $2, 'Informe técnico de prueba', 'PC-PRUEBA') AS n",
          [anio, codigo]
        )
      ).n

    it('da números seguidos en el año y vuelve a 1 en otro año', async () => {
      const { proximo } = await uno<{ proximo: number }>(
        'SELECT proximo_informe_tecnico(2091::smallint) AS proximo'
      )
      expect(proximo).toBe(1)
      expect(await emitir(2091)).toBe(1)
      expect(await emitir(2091)).toBe(2)
      expect(await emitir(2092)).toBe(1)
      const { despues } = await uno<{ despues: number }>(
        'SELECT proximo_informe_tecnico(2091::smallint) AS despues'
      )
      expect(despues).toBe(3)
    })

    it('anota el informe con el código en mayúsculas y no acepta un código raro', async () => {
      const n = await emitir(2093, ' fa-ji-h ')
      const { codigo } = await uno<{ codigo: string }>(
        'SELECT codigo FROM informes_tecnicos WHERE anio = 2093 AND numero = $1',
        [n]
      )
      expect(codigo).toBe('FA-JI-H')
      await debeFallar(
        "SELECT emitir_informe_tecnico(2093::smallint, 'FA JI', 'x', 'PC')",
        [],
        /informes_tecnicos_codigo_check/
      )
    })
  })

  describe('047: actualizaciones del programa', () => {
    const firma = 'F'.repeat(88)
    const huella = 'a'.repeat(64)
    const iniciar = async (version: string, tamano: number, partes: number): Promise<number> =>
      (
        await uno<{ id: number }>(
          "SELECT iniciar_version($1, false, ' Arreglos ', $2, $3, $4, $5, 'admin') AS id",
          [version, huella, firma, tamano, partes]
        )
      ).id
    const listas = async (): Promise<string[]> =>
      (
        await db.query('SELECT version FROM versiones_app WHERE lista ORDER BY subida_en, id')
      ).rows.map((r) => r.version)

    it('publica en partes y solo se ve cuando llegaron todas', async () => {
      const id = await iniciar('90.0.1', 5, 2)
      await db.query('SELECT guardar_parte_version($1, 0, $2)', [id, Buffer.from([1, 2, 3])])
      expect(await listas()).not.toContain('90.0.1')
      await debeFallar('SELECT terminar_version($1)', [id], /incompleta \(1 de 2/)
      await db.query('SELECT guardar_parte_version($1, 1, $2)', [id, Buffer.from([4, 5])])
      await db.query('SELECT terminar_version($1)', [id])
      expect(await listas()).toContain('90.0.1')
      await debeFallar(
        'SELECT guardar_parte_version($1, 0, $2)',
        [id, Buffer.from([1])],
        /no corresponde/
      )
      await debeFallar(
        "SELECT iniciar_version('90.0.1', false, '', $1, $2, 1, 1, 'x')",
        [huella, firma],
        /ya está publicada/
      )
    })

    it('se quedan solo las 2 últimas versiones, con sus partes', async () => {
      for (const v of ['90.0.2', '90.0.3']) {
        const id = await iniciar(v, 1, 1)
        await db.query('SELECT guardar_parte_version($1, 0, $2)', [id, Buffer.from([9])])
        await db.query('SELECT terminar_version($1)', [id])
      }
      expect(await listas()).toEqual(['90.0.2', '90.0.3'])
      const { huerfanas } = await uno<{ huerfanas: number }>(
        'SELECT count(*)::int AS huerfanas FROM versiones_app_partes p WHERE NOT EXISTS (SELECT 1 FROM versiones_app v WHERE v.id = p.version_id)'
      )
      expect(huerfanas).toBe(0)
    })

    it('no acepta una versión con formato raro', async () => {
      await debeFallar(
        "SELECT iniciar_version('1.0', false, '', $1, $2, 1, 1, 'x')",
        [huella, firma],
        /versiones_app_version_check/
      )
    })
  })

  describe('066: actividad con nombre, credencial e IP', () => {
    it('guarda la identidad, filtra por rol y sigue aceptando la forma anterior', async () => {
      await db.query(
        `SELECT registrar_actividad('tecnico', 'PEREZ JUAN', 'PC-9', 'Prueba 066', 'detalle',
          'SGOP. PEREZ JUAN', '1712345678', '192.168.1.45')`
      )
      // Una PC con la version anterior sigue pudiendo anotar
      await db.query(
        `SELECT registrar_actividad('admin', 'general', 'PC-8', 'Prueba 066 vieja', NULL)`
      )
      await db.query(`SELECT registrar_ingreso('admin', 'nadie066', 'FALLIDO', 'PC-7', '10.0.0.7')`)
      const filas = async (
        rol: string
      ): Promise<
        { accion: string; nombre: string | null; cedula: string | null; ip: string | null }[]
      > =>
        (
          await db.query(
            "SELECT accion, nombre, cedula, ip FROM ver_actividad_completa(current_date, current_date, '066', $1, 50)",
            [rol]
          )
        ).rows
      const tecnico = await filas('tecnico')
      expect(tecnico).toEqual([
        {
          accion: 'Prueba 066',
          nombre: 'SGOP. PEREZ JUAN',
          cedula: '1712345678',
          ip: '192.168.1.45'
        }
      ])
      const admin = await filas('admin')
      // Los administradores: lo anotado con la forma vieja (sin IP) y su ingreso fallido
      expect(admin.map((f) => f.accion).sort()).toEqual([
        'Clave equivocada al entrar',
        'Prueba 066 vieja'
      ])
      expect(admin.find((f) => f.accion === 'Prueba 066 vieja')?.ip).toBeNull()
      const { n } = await uno<{ n: number }>(
        "SELECT count(*)::int AS n FROM ver_actividad_completa(current_date, current_date, 'nadie066', 'fallidos', 50) WHERE ip = '10.0.0.7'"
      )
      expect(n).toBe(1)
    })
  })

  describe('067: prioridad por grado y caso prioritario', () => {
    const cedulaDeGrado = async (grado: string): Promise<string> =>
      (
        await uno<{ cedula: string }>(
          `SELECT p.cedula FROM personal p JOIN grados g ON g.id = p.grado_id
           WHERE g.nombre = $1 LIMIT 1`,
          [grado]
        )
      ).cedula
    const prioridadDe = async (id: number): Promise<{ prioridad: number; caso: boolean }> =>
      uno('SELECT prioridad, caso_prioritario AS caso FROM tickets WHERE id = $1', [id])

    it('los grados quedan por escalafón', async () => {
      const { rows } = await db.query<{ nombre: string; prioridad: number }>(
        `SELECT nombre, prioridad FROM grados
         WHERE nombre IN ('TGRL', 'CRNL', 'CAPT', 'SUBM', 'SGOP', 'SPNR')`
      )
      const mapa = Object.fromEntries(rows.map((r) => [r.nombre, r.prioridad]))
      expect(mapa).toEqual({ TGRL: 4, CRNL: 3, CAPT: 2, SUBM: 2, SGOP: 1, SPNR: 1 })
    })

    it('sin prioridad, el ticket toma la del grado; con caso prioritario, Crítica', async () => {
      const coronel = await nuevoTicket(await cedulaDeGrado('CRNL'))
      expect(await prioridadDe(coronel)).toEqual({ prioridad: 3, caso: false })
      const sargento = await nuevoTicket(await cedulaDeGrado('SGOP'))
      expect((await prioridadDe(sargento)).prioridad).toBe(1)
      await db.query('UPDATE tickets SET caso_prioritario = true WHERE id = $1', [sargento])
      expect(await prioridadDe(sargento)).toEqual({ prioridad: 4, caso: true })
      // Mientras esta marcado, no baja de Critica
      await db.query('UPDATE tickets SET prioridad = 2 WHERE id = $1', [sargento])
      expect((await prioridadDe(sargento)).prioridad).toBe(4)
      // Al quitar la marca se puede ajustar
      await db.query('UPDATE tickets SET caso_prioritario = false, prioridad = 2 WHERE id = $1', [
        sargento
      ])
      expect(await prioridadDe(sargento)).toEqual({ prioridad: 2, caso: false })
      const { rows } = await db.query<{ nota: string }>(
        'SELECT nota FROM ticket_historial WHERE ticket_id = $1 ORDER BY id',
        [sargento]
      )
      expect(rows.map((r) => r.nota)).toEqual([
        'Alta del ticket',
        'Marcado como caso prioritario',
        'Quitada la marca de caso prioritario · Prioridad Media'
      ])
    })

    it('registra con la prioridad elegida o con la del grado, y la forma anterior sigue', async () => {
      const reparto = '(SELECT min(id) FROM repartos)'
      const cedula = await cedulaDeGrado('SGOS')
      const reservar = async (): Promise<number> =>
        (await uno<{ n: number }>(`SELECT reservar_numero_ticket('PC-1', ${reparto}) AS n`)).n
      const elegido = await uno<{ numero: number }>(
        `SELECT numero FROM registrar_ticket($1, $2, '0991234567', 'Sin red', 'PC-1', false,
           NULL, NULL, NULL, NULL, 3::smallint, false)`,
        [await reservar(), cedula]
      )
      expect((await prioridadDe(elegido.numero)).prioridad).toBe(3)
      const urgente = await uno<{ numero: number }>(
        `SELECT numero FROM registrar_ticket($1, $2, '0991234567', 'Sin red', 'PC-1', false,
           NULL, NULL, NULL, NULL, NULL, true)`,
        [await reservar(), cedula]
      )
      expect(await prioridadDe(urgente.numero)).toEqual({ prioridad: 4, caso: true })
      const nota = await uno<{ nota: string }>(
        'SELECT nota FROM ticket_historial WHERE ticket_id = $1 ORDER BY id LIMIT 1',
        [urgente.numero]
      )
      expect(nota.nota).toBe('Alta del ticket · Caso prioritario')
      const anterior = await uno<{ numero: number }>(
        `SELECT numero FROM registrar_ticket($1, $2, '0991234567', 'Sin red', 'PC-1')`,
        [await reservar(), cedula]
      )
      expect((await prioridadDe(anterior.numero)).prioridad).toBe(1)
      await debeFallar(
        `SELECT * FROM registrar_ticket($1, $2, '0991234567', 'Sin red', 'PC-1', false,
           NULL, NULL, NULL, NULL, 7::smallint, false)`,
        [await reservar(), cedula],
        /prioridad no es válida/
      )
    })

    it('el administrador cambia la prioridad de un grado', async () => {
      const id = (await uno<{ id: number }>("SELECT id FROM grados WHERE nombre = 'SLDO'")).id
      await db.query('SELECT cambiar_prioridad_grado($1, 2::smallint)', [id])
      const fila = await uno<{ prioridad: number }>('SELECT prioridad FROM grados WHERE id = $1', [
        id
      ])
      expect(fila.prioridad).toBe(2)
      await debeFallar(
        'SELECT cambiar_prioridad_grado($1, 0::smallint)',
        [id],
        /prioridad no es válida/
      )
    })
  })

  describe('070: eliminar un técnico dejando registro', () => {
    const maestro = async (): Promise<number> =>
      (await uno<{ id: number }>('SELECT id FROM administradores WHERE maestro LIMIT 1')).id
    const otro = async (nombre: string): Promise<number> =>
      (
        await uno<{ id: number }>('INSERT INTO tecnicos (nombres) VALUES ($1) RETURNING id', [
          nombre
        ])
      ).id

    it('solo el maestro, con motivo y sin tickets abiertos', async () => {
      const id = await otro('TÉCNICO A ELIMINAR')
      await debeFallar('SELECT eliminar_tecnico($1, $2, $3)', [id, 0, 'x'], /administrador maestro/)
      await debeFallar('SELECT eliminar_tecnico($1, $2, $3)', [id, await maestro(), '  '], /motivo/)
      const ticket = await nuevoTicket()
      await db.query('UPDATE tickets SET tecnico_id = $2, estado_id = 2 WHERE id = $1', [
        ticket,
        id
      ])
      await debeFallar(
        'SELECT eliminar_tecnico($1, $2, $3)',
        [id, await maestro(), 'Ya no trabaja aquí'],
        /Asígnelos a otro técnico/
      )
    })

    it('queda inactivo, fuera de la lista y en el registro de eliminados', async () => {
      const id = await otro('TÉCNICO QUE SE VA')
      await db.query('SELECT eliminar_tecnico($1, $2, $3)', [id, await maestro(), 'Cambio de área'])
      const fila = await uno<{ activo: boolean; clave: string | null }>(
        'SELECT activo, clave_cifrada AS clave FROM tecnicos WHERE id = $1',
        [id]
      )
      expect(fila).toEqual({ activo: false, clave: null })
      const { rows } = await db.query('SELECT id FROM usuarios_tecnicos() WHERE id = $1', [id])
      expect(rows).toHaveLength(0)
      const registro = await uno<{ motivo: string; eliminado_por: string }>(
        'SELECT motivo, eliminado_por FROM tecnicos_eliminados() WHERE id = $1',
        [id]
      )
      expect(registro.motivo).toBe('Cambio de área')
      expect(registro.eliminado_por).toBeTruthy()
      // No se reactiva ni se elimina dos veces
      await db.query('SELECT activar_tecnico($1, true)', [id])
      expect(
        (await uno<{ activo: boolean }>('SELECT activo FROM tecnicos WHERE id = $1', [id])).activo
      ).toBe(false)
      await debeFallar(
        'SELECT eliminar_tecnico($1, $2, $3)',
        [id, await maestro(), 'otra vez'],
        /ya fue eliminado/
      )
    })
  })

  describe('072: bloquear una PC y cerrar su sesión a distancia', () => {
    const A = 'a'.repeat(64)
    const A2 = 'b'.repeat(64)
    const OTRA = 'c'.repeat(64)
    const SERVIDOR = 'd'.repeat(64)
    let maestro: number

    const pc = async (id: string, nombre: string, ip: string, usuario = ''): Promise<void> => {
      await db.query(
        `INSERT INTO presencia_clientes (cliente_id, nombre, ip, usuario, rol, version)
         VALUES ($1, $2, $3, $4, '', '1.0.11')`,
        [id, nombre, ip, usuario]
      )
    }
    const bloqueada = async (id: string | null, ip: string): Promise<boolean> =>
      (await uno<{ b: boolean }>('SELECT conexion_bloqueada($1, $2::inet) AS b', [id, ip])).b

    beforeAll(async () => {
      maestro = (await uno<{ id: number }>('SELECT id FROM administradores WHERE maestro LIMIT 1'))
        .id
      await pc(A, 'PC-AJENA', '10.9.0.5', 'PERSONA UNO')
      await pc(A2, 'pc-ajena', '10.9.0.6')
      await pc(OTRA, 'PC-TICS', '10.9.0.7', 'PERSONA DOS')
      await pc(SERVIDOR, 'PC-SERVIDOR', '127.0.0.1')
    })

    it('solo el maestro, con motivo, y nunca el servidor ni la propia PC', async () => {
      const sql = 'SELECT bloquear_pc($1, $2, $3, $4)'
      await debeFallar(sql, [A, 0, 'x', OTRA], /administrador maestro/)
      await debeFallar(sql, [A, maestro, ' ', OTRA], /motivo/)
      await debeFallar(sql, [SERVIDOR, maestro, 'x', OTRA], /es el servidor/)
      await debeFallar(sql, [OTRA, maestro, 'x', OTRA], /está usando/)
      await debeFallar(sql, [A2, maestro, 'x', A], /está usando/)
      await debeFallar('SELECT permitir_pc($1, $2)', [A, maestro], /no está bloqueada/)
    })

    it('bloquea la PC por identificador, por nombre y, en versiones anteriores, por IP', async () => {
      await db.query('SELECT bloquear_pc($1, $2, $3, $4)', [A, maestro, 'No es de TICs', OTRA])
      await debeFallar(
        'SELECT bloquear_pc($1, $2, $3, $4)',
        [A2, maestro, 'x', OTRA],
        /ya está bloqueada/
      )
      expect(await bloqueada(A, '10.9.0.99')).toBe(true)
      expect(await bloqueada(A2, '10.9.0.6')).toBe(true)
      expect(await bloqueada(null, '10.9.0.5')).toBe(true)
      expect(await bloqueada('', '10.9.0.5')).toBe(true)
      expect(await bloqueada(OTRA, '10.9.0.5')).toBe(false)
      expect(await bloqueada(null, '10.9.0.7')).toBe(false)
      expect(await bloqueada(null, '10.9.0.200')).toBe(false)
      expect(await bloqueada(A, '127.0.0.1')).toBe(false)
      const fila = await uno<{ motivo: string; por: string }>(
        'SELECT bloqueo_motivo AS motivo, bloqueo_por AS por FROM listar_pcs() WHERE cliente_id = $1',
        [A]
      )
      expect(fila.motivo).toBe('No es de TICs')
      expect(fila.por).toBeTruthy()
    })

    it('si la IP pasa a otra PC, la nueva no queda bloqueada', async () => {
      await db.query('SAVEPOINT ip')
      await db.query(
        "UPDATE presencia_clientes SET ip = '10.9.0.5', ultimo_contacto = clock_timestamp() WHERE cliente_id = $1",
        [OTRA]
      )
      expect(await bloqueada(null, '10.9.0.5')).toBe(false)
      await db.query('ROLLBACK TO SAVEPOINT ip')
    })

    it('todas las formas de ingreso rechazan a la PC bloqueada', async () => {
      await db.query('SAVEPOINT remota')
      // La prueba corre en el servidor, que esta exento: se simula una PC de la red
      await db.query(
        'CREATE OR REPLACE FUNCTION verif_migraciones.ip_del_servidor(p_ip inet) RETURNS boolean LANGUAGE sql AS $$ SELECT false $$'
      )
      await db.query("SELECT set_config('helpdesk.cliente', $1, true)", [A])
      const intentos: [string, unknown[]][] = [
        ['SELECT * FROM verificar_administrador($1, $2)', ['general', 'x']],
        ['SELECT * FROM verificar_tecnico($1, $2)', [tecnico, 'x']],
        ['SELECT * FROM verificar_solicitante($1, $2)', [cedulaConTelefono, 'x']],
        ['SELECT crear_clave_tecnico($1, $2)', [tecnico, 'Clave-larga-2026']],
        ['SELECT recuperar_clave($1, $2, $3)', ['general', 'x', 'Clave-larga-2026']]
      ]
      for (const [sql, datos] of intentos) await debeFallar(sql, datos, /bloqueada por TICs/)
      expect((await uno<{ o: string }>("SELECT orden_para_pc($1, '') AS o", [A])).o).toBe(
        'BLOQUEADA'
      )
      await db.query("SELECT set_config('helpdesk.cliente', $1, true)", [OTRA])
      await db.query('SELECT * FROM verificar_tecnico($1, $2)', [tecnico, 'x'])
      await db.query('ROLLBACK TO SAVEPOINT remota')
    })

    it('el identificador de la PC no reemplaza su nombre en el historial de tickets', async () => {
      const fuente = readFileSync(join(raiz, 'src/main/db.ts'), 'utf-8')
      const ajuste = /-c (helpdesk\.\w+)=/.exec(fuente)?.[1]
      await db.query('SELECT set_config($1, $2, true)', [ajuste, A])
      const id = await nuevoTicket()
      const { rows } = await db.query('SELECT pc FROM ticket_historial WHERE ticket_id = $1', [id])
      expect(rows.map((f) => f.pc)).toEqual(['PC-PRUEBA'])
    })

    it('al permitirla vuelve a entrar y el bloqueo queda en el registro', async () => {
      // Desde cualquiera de las filas de la misma PC
      await db.query('SELECT permitir_pc($1, $2)', [A2, maestro])
      expect(await bloqueada(A, '10.9.0.5')).toBe(false)
      const fila = await uno<{ motivo: string; por: string | null }>(
        'SELECT motivo, permitida_por AS por FROM pcs_bloqueadas WHERE cliente_id = $1',
        [A]
      )
      expect(fila.motivo).toBe('No es de TICs')
      expect(fila.por).toBeTruthy()
    })

    it('073: elimina de la lista solo una PC sin contacto y sin bloqueo; si vuelve, aparece', async () => {
      const eliminar = 'SELECT eliminar_pc($1, $2)'
      const enLista = async (): Promise<boolean> =>
        (
          await uno<{ si: boolean }>(
            'SELECT EXISTS (SELECT 1 FROM listar_pcs() WHERE cliente_id = $1) AS si',
            [A]
          )
        ).si
      await db.query('SAVEPOINT lista')
      await debeFallar(eliminar, [A, 0], /administrador maestro/)
      await debeFallar(eliminar, [A, maestro], /está conectada/)
      await db.query(
        "UPDATE presencia_clientes SET ultimo_contacto = clock_timestamp() - interval '1 day' WHERE cliente_id = $1",
        [A]
      )
      await db.query('SELECT bloquear_pc($1, $2, $3, $4)', [A, maestro, 'x', OTRA])
      await debeFallar(eliminar, [A, maestro], /está bloqueada/)
      await db.query('SELECT permitir_pc($1, $2)', [A, maestro])
      expect(await enLista()).toBe(true)
      await db.query(eliminar, [A, maestro])
      expect(await enLista()).toBe(false)
      await db.query("SELECT registrar_presencia($1, 'PC-AJENA', '', '', '1.0.11')", [A])
      expect(await enLista()).toBe(true)
      await db.query('ROLLBACK TO SAVEPOINT lista')
    })

    it('cierra la sesión una sola vez y solo a la persona que estaba', async () => {
      const cerrar = 'SELECT cerrar_sesion_pc($1, $2, $3)'
      const orden = async (usuario: string): Promise<string> =>
        (await uno<{ o: string }>('SELECT orden_para_pc($1, $2) AS o', [A, usuario])).o
      await debeFallar(cerrar, [A, maestro, OTRA], /versión anterior/)
      expect(await orden('PERSONA UNO')).toBe('')
      await debeFallar(cerrar, [A, 0, OTRA], /administrador maestro/)
      await debeFallar(cerrar, [A2, maestro, OTRA], /no tiene una sesión/)
      await db.query(cerrar, [A, maestro, OTRA])
      expect(await orden('PERSONA UNO')).toBe('CERRAR')
      expect(await orden('PERSONA UNO')).toBe('')
      await db.query(cerrar, [A, maestro, OTRA])
      expect(await orden('PERSONA TRES')).toBe('')
    })
  })

  describe('074: deshacer una carga del parque informático', () => {
    const cargar = async (reparto: number, filas: unknown[], mover = false): Promise<number> => {
      const { carga } = await uno<{ carga: number }>(
        `SELECT preparar_inventario('parque.xlsx', $1, $2, 0, 'admin', 'PC-1') AS carga`,
        [reparto, JSON.stringify(filas)]
      )
      await db.query('SELECT aplicar_inventario($1, $2)', [carga, mover])
      return carga
    }
    const deshacer = async (carga: number): Promise<Record<string, number>> =>
      (
        await uno<{ v: Record<string, number> }>(
          `SELECT deshacer_carga($1, 'Archivo equivocado', 'ADMIN', 'PC-1') AS v`,
          [carga]
        )
      ).v
    const foto = async (codigo: string): Promise<Record<string, unknown> | undefined> => {
      const f = await uno<{ f: Record<string, unknown> } | undefined>(
        `SELECT to_jsonb(e) - 'actualizado_en' AS f FROM equipos e WHERE codigo = $1`,
        [codigo]
      )
      return f?.f
    }
    let reparto: number
    let otro: number
    beforeAll(async () => {
      const { rows } = await db.query<{ id: number }>('SELECT id FROM repartos ORDER BY id LIMIT 2')
      ;[reparto, otro] = rows.map((f) => f.id)
    })

    it('quita los nuevos y devuelve los datos, el custodio y el reparto de los que cambió', async () => {
      await cargar(reparto, [
        {
          fila: 1,
          codigo: 'D74-1',
          serial: 'SD74-1',
          marca: 'HP',
          memoria: '8 GB',
          otros: { A: '1' }
        }
      ])
      const antes = await foto('D74-1')
      const carga = await cargar(
        otro,
        [
          {
            fila: 1,
            codigo: 'D74-1',
            serial: 'SD74-1',
            marca: 'DELL',
            ip: '10.7.4.1',
            otros: { A: '2', B: '3' },
            responsable_cedula: cedulaConTelefono
          },
          { fila: 2, codigo: 'D74-2', serial: 'SD74-2' }
        ],
        true
      )
      expect(await foto('D74-1')).toMatchObject({ marca: 'DELL', reparto_id: otro })
      expect(await deshacer(carga)).toEqual({ quitados: 1, devueltos: 1, conservados: 0 })
      expect(await foto('D74-1')).toEqual(antes)
      expect(await foto('D74-2')).toBeUndefined()
      const mov = await uno<{ a_custodio: string | null; de_cedula: string }>(
        `SELECT m.a_custodio, m.de_cedula FROM equipos_movimientos m JOIN equipos e ON e.id = m.equipo_id
         WHERE e.codigo = 'D74-1' ORDER BY m.id DESC LIMIT 1`
      )
      expect(mov).toEqual({ a_custodio: null, de_cedula: cedulaConTelefono })
      await debeFallar("SELECT deshacer_carga($1, 'x', 'A', 'P')", [carga], /ya se deshizo/)
    })

    it('se puede volver a cargar el archivo corregido', async () => {
      const carga = await cargar(reparto, [{ fila: 1, codigo: 'D74-3', serial: 'MAL' }])
      await deshacer(carga)
      await cargar(reparto, [{ fila: 1, codigo: 'D74-3', serial: 'BIEN' }])
      expect(await foto('D74-3')).toMatchObject({ serial: 'BIEN' })
    })

    it('no toca los que cambiaron después ni los que ya tienen un ticket', async () => {
      const carga = await cargar(reparto, [
        { fila: 1, codigo: 'D74-4', serial: 'SD74-4' },
        { fila: 2, codigo: 'D74-5', serial: 'SD74-5' },
        { fila: 3, codigo: 'D74-6', serial: 'SD74-6' }
      ])
      await db.query(
        `SELECT mover_equipo((SELECT id FROM equipos WHERE codigo = 'D74-4'), 'A BODEGA', NULL, '', 'T', 'PC')`
      )
      const ticket = await nuevoTicket()
      await db.query(
        `UPDATE tickets SET equipo_codigo = (SELECT codigo_tic FROM equipos WHERE codigo = 'D74-5')
         WHERE id = $1`,
        [ticket]
      )
      const { rows } = await db.query(
        'SELECT accion, motivo FROM revisar_deshacer_carga($1) ORDER BY equipo_id',
        [carga]
      )
      expect(rows).toEqual([
        { accion: 'CONSERVAR', motivo: 'cambió después de la carga' },
        { accion: 'CONSERVAR', motivo: 'ya tiene un ticket' },
        { accion: 'QUITAR', motivo: null }
      ])
      expect(await deshacer(carga)).toEqual({ quitados: 1, devueltos: 0, conservados: 2 })
      expect(await foto('D74-4')).toBeDefined()
      expect(await foto('D74-5')).toBeDefined()
    })

    it('la zona horaria de la PC no cambia el resultado', async () => {
      const carga = await cargar(reparto, [{ fila: 1, codigo: 'D74-7', serial: 'SD74-7' }])
      await db.query("SET LOCAL timezone TO 'Asia/Tokyo'")
      const r = await uno<{ accion: string }>('SELECT accion FROM revisar_deshacer_carga($1)', [
        carga
      ])
      await db.query("SET LOCAL timezone TO 'America/Guayaquil'")
      expect(r.accion).toBe('QUITAR')
    })

    it('exige motivo y rechaza una carga anterior a la 074', async () => {
      const carga = await cargar(reparto, [{ fila: 1, codigo: 'D74-8', serial: 'SD74-8' }])
      await debeFallar("SELECT deshacer_carga($1, ' ', 'A', 'P')", [carga], /motivo/)
      await db.query('UPDATE cargas_inventario SET personas = NULL WHERE id = $1', [carga])
      await debeFallar(
        "SELECT deshacer_carga($1, 'x', 'A', 'P')",
        [carga],
        /anterior a esta opción/
      )
    })
  })

  describe('075: pases a otro reparto', () => {
    let destino: number
    let origen: number
    let recibe: string
    let persona: string
    const equipoDe = async (codigo: string, cedula: string): Promise<number> => {
      const { id } = await uno<{ id: number }>(
        'INSERT INTO equipos (codigo, reparto_id, responsable_cedula) VALUES ($1, $2, $3) RETURNING id',
        [codigo, origen, cedula]
      )
      return id
    }
    const registrar = (
      cedula: string,
      a: number,
      equipos: unknown[] = []
    ): Promise<{ pase: number; movimientos: number[] }> =>
      uno<{ v: { pase: number; movimientos: number[] } }>(
        `SELECT registrar_pase($1, $2, '2026-12-10', 'MEMO 15', '', $3, 'TECNICO', 'PC-1') AS v`,
        [cedula, a, JSON.stringify(equipos)]
      ).then((f) => f.v)
    const estadoPase = async (id: number): Promise<string> =>
      (await uno<{ estado: string }>('SELECT estado FROM pases WHERE id = $1', [id])).estado

    beforeAll(async () => {
      const { rows } = await db.query<{ cedula: string; reparto_id: number }>(
        `SELECT cedula, reparto_id FROM personal WHERE vigente AND cedula NOT IN ($1, $2)
         ORDER BY cedula LIMIT 2`,
        [cedulaConTelefono, cedulaSinTelefono]
      )
      persona = rows[0].cedula
      origen = rows[0].reparto_id
      recibe = rows[1].cedula
      destino = (
        await uno<{ id: number }>('SELECT id FROM repartos WHERE id <> $1 ORDER BY id LIMIT 1', [
          origen
        ])
      ).id
    })

    it('entrega un equipo, manda otro a la bodega y la persona sigue en su reparto', async () => {
      const a = await equipoDe('P75-1', persona)
      const b = await equipoDe('P75-2', persona)
      const c = await equipoDe('P75-3', persona)
      const r = await registrar(persona, destino, [{ id: a, cedula: recibe }, { id: b }])
      expect(r.movimientos).toHaveLength(2)
      const { rows } = await db.query(
        `SELECT codigo, responsable_cedula, situacion_equipo(e) AS s FROM equipos e
         WHERE codigo LIKE 'P75-%' ORDER BY codigo`
      )
      expect(rows).toEqual([
        { codigo: 'P75-1', responsable_cedula: recibe, s: 'CON RESPONSABLE' },
        { codigo: 'P75-2', responsable_cedula: null, s: 'EN BODEGA' },
        { codigo: 'P75-3', responsable_cedula: persona, s: 'CON RESPONSABLE' }
      ])
      const p = await uno<{ reparto_id: number; vigente: boolean }>(
        'SELECT reparto_id, vigente FROM personal WHERE cedula = $1',
        [persona]
      )
      expect(p).toEqual({ reparto_id: origen, vigente: true })
      await debeFallar(
        `SELECT registrar_pase($1, $2, '2026-12-10', '', '', '[]', 'T', 'PC')`,
        [persona, destino],
        /ya tiene un pase en trámite/
      )
      // El que falta se entrega despues; uno que ya no es suyo, no
      await debeFallar(
        "SELECT entregar_equipos_pase($1, $2, 'T', 'PC')",
        [r.pase, JSON.stringify([{ id: a }])],
        /ya no está a nombre/
      )
      await db.query("SELECT entregar_equipos_pase($1, $2, 'T', 'PC')", [
        r.pase,
        JSON.stringify([{ id: c }])
      ])
      // El administrador lo completa: cambia de reparto y queda en el historial
      await db.query("SELECT completar_pase($1, 'ADMIN', 'PC')", [r.pase])
      expect(await estadoPase(r.pase)).toBe('COMPLETADO')
      const q = await uno<{ reparto_id: number; directoria_id: number | null; notas: number }>(
        `SELECT reparto_id, directoria_id, (SELECT count(*)::int FROM personal_historial h
           WHERE h.cedula = p.cedula AND dato = 'reparto') AS notas FROM personal p WHERE cedula = $1`,
        [persona]
      )
      expect(q).toEqual({ reparto_id: destino, directoria_id: null, notas: 1 })
      await debeFallar(
        "SELECT completar_pase($1, 'ADMIN', 'PC')",
        [r.pase],
        /ya no está en trámite/
      )
    })

    it('si un equipo no se puede entregar, no se registra nada', async () => {
      const a = await equipoDe('P75-4', recibe)
      await debeFallar(
        `SELECT registrar_pase($1, $2, '2026-12-10', '', '', $3, 'T', 'PC')`,
        [recibe, destino, JSON.stringify([{ id: a, cedula: recibe }])],
        /Ese ya es el custodio|ya está en ese reparto/
      )
      const { n } = await uno<{ n: number }>(
        'SELECT count(*)::int AS n FROM pases WHERE cedula = $1',
        [recibe]
      )
      expect(n).toBe(0)
    })

    it('se completa solo cuando la persona llega a su destino, no con otro reparto', async () => {
      const { id: lejos } = await uno<{ id: number }>("SELECT crear_reparto('DESTINO 75') AS id")
      const r = await registrar(persona, lejos)
      await db.query('UPDATE personal SET reparto_id = $2 WHERE cedula = $1', [persona, origen])
      expect(await estadoPase(r.pase)).toBe('EN TRÁMITE')
      await db.query('UPDATE personal SET reparto_id = $2 WHERE cedula = $1', [persona, lejos])
      expect(await estadoPase(r.pase)).toBe('COMPLETADO')
    })

    it('se anula con motivo y se puede registrar otro', async () => {
      const r = await registrar(persona, origen)
      await debeFallar("SELECT anular_pase($1, '', 'ADMIN')", [r.pase], /motivo/)
      await db.query("SELECT anular_pase($1, 'Se suspendió', 'ADMIN')", [r.pase])
      expect(await estadoPase(r.pase)).toBe('ANULADO')
      await registrar(persona, origen)
    })
  })
})
