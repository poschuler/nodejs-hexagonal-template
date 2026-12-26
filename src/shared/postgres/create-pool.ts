import { Pool } from "pg";
import type { BaseLogger } from "pino";

import type { PostgresConfig } from "../config/config.js";

export function createPool(config: PostgresConfig, logger: BaseLogger): Pool {
  const pool = new Pool({
    host: config.host,
    port: config.port,
    user: config.user,
    password: config.password,
    database: config.dbName,
    max: 10,
    // Fail fast instead of queueing forever when Postgres is unreachable or
    // every connection is busy.
    connectionTimeoutMillis: 5_000,
    statement_timeout: 10_000,
    // Enforced by the client, so it also fires when Postgres hangs and cannot
    // apply statement_timeout. Above it, so Postgres usually cancels first.
    query_timeout: 12_000,
  });

  // An idle connection that breaks (Postgres restarts) emits "error" on the
  // pool, and without a listener Node ends the process. The pool already
  // drops the connection and opens another when needed: a warning is enough.
  pool.on("error", (error: Error & { code?: string }) => {
    // Not the error itself: pg attaches the whole client to it, and the log
    // would show its internal state.
    const { message, code } = error;
    logger.warn({ err: { message, code } }, "Idle Postgres client failed");
  });

  return pool;
}
