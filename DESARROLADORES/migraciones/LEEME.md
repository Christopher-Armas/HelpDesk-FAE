# Migraciones originales (historial)

Cambios de la base del 001 al 085, en el orden en que se aplicaron, y `schema.sql` (las tablas del
escalafon, anteriores al 001). Desde el 2026-12-01 la base nueva se crea con `db/base_completa.sql`,
que equivale a `schema.sql` mas estas migraciones. Se conservan para:

- Poner al dia una base que ya existe: comparar con su tabla `migraciones` y aplicar solo las que
  falten, en orden, con `postgres`, despues de un respaldo. Al final, `db/usuario_app.sql`.
- Saber por que y cuando cambio cada parte de la base.

Un cambio nuevo va aqui como `086_...sql` (con `INSERT INTO migraciones`), se aplica a las bases
existentes y despues se vuelve a generar `db/base_completa.sql`:

1. Crear una base vacia y aplicar `schema.sql` y todas las migraciones en orden, con
   `PGOPTIONS="-c search_path=public"`.
2. `pg_dump --no-owner --column-inserts` de esa base (sin datos reales).
3. Poner la cabecera de `db/base_completa.sql`, quitar las lineas `\restrict` y `\unrestrict` y dejar
   `servidor_id` como `gen_random_uuid()::text`.
4. Comprobar: cargarla en otra base vacia, compararla con la del paso 1 y correr `npm run test:db`.
5. Si el codigo usa algo de la migracion nueva, poner su numero y una funcion que crea en
   `src/shared/versionBase.ts` (`MIGRACION_NECESARIA`): asi la app avisa al entrar si la base del
   servidor va atrasada, en vez de fallar a la mitad de una pantalla.
