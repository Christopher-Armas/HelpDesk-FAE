import { app } from 'electron'
import { createHash } from 'crypto'
import { hostname } from 'os'

// Identificador estable de esta instalacion (PC y usuario de Windows). Lo usan el registro de
// presencia (048) y cada conexion a la base, para que el ingreso sepa si la PC esta bloqueada (072).
export function idDeEstaPc(): string {
  return createHash('sha256')
    .update(hostname())
    .update('\0')
    .update(app.getPath('userData'))
    .digest('hex')
}
