import type { Client, Pool } from 'pg'

// La identidad ya existe desde la migracion 001; no modifica datos de la base.
export async function identificarServidor(cliente: Client | Pool): Promise<string> {
  const consulta = {
    text: `SELECT valor FROM public.configuracion
           WHERE clave = 'servidor_id'
             AND to_regclass('public.tickets') IS NOT NULL
             AND to_regclass('public.personal') IS NOT NULL
             AND to_regclass('public.migraciones') IS NOT NULL`,
    query_timeout: 5000
  }
  const resultado = await cliente.query<{ valor: string }>(consulta)
  const id = resultado.rows[0]?.valor
  if (!id || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) {
    throw Object.assign(new Error('La base no tiene una identidad de HelpDesk válida.'), {
      code: 'HD_SERVIDOR_INVALIDO'
    })
  }
  return id
}
