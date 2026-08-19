import pg from "pg";

// Pool de conexiones: abrir una conexión a Postgres por query sería carísimo
// (handshake TCP + auth en cada una). El pool mantiene un puñado abiertas y
// las reparte entre requests concurrentes. Se crea UNA vez por proceso.
let pool: pg.Pool | undefined;

export function getPool(databaseUrl: string): pg.Pool {
  if (!pool) {
    pool = new pg.Pool({ connectionString: databaseUrl });
  }
  return pool;
}
