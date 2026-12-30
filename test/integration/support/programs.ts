import { spawn } from "node:child_process";
import { once } from "node:events";

import type { Kysely } from "kysely";
import { sql } from "kysely";
import { inject, onTestFinished } from "vitest";

// The real program in its own process. It gets only these variables, so
// nothing set on this computer can make a test pass.
export function run(
  file: string,
  env: Record<string, string>,
  args: string[] = [],
) {
  const child = spawn(process.execPath, ["--import", "tsx", file, ...args], {
    env,
  });
  onTestFinished(() => {
    child.kill("SIGKILL");
  });

  let output = "";
  const collect = (chunk: Buffer) => {
    output += chunk.toString();
  };
  child.stdout.on("data", collect);
  child.stderr.on("data", collect);

  return {
    output: () => output,
    exitCode: once(child, "close").then(([code]: unknown[]) => code),
    stop: () => child.kill("SIGTERM"),
  };
}

// What a program needs to use the database of this test.
export async function envFor(db: Kysely<unknown>) {
  const server = inject("postgres");
  const { rows } = await sql<{ name: string }>`
    select current_database() as name
  `.execute(db);

  return {
    PG_HOST: server.host,
    PG_PORT: String(server.port),
    PG_USER: server.user,
    PG_PASSWORD: server.password,
    PG_NAME: rows[0]?.name,
  };
}
