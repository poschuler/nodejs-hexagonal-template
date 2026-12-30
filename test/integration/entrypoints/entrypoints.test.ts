import { once } from "node:events";
import { createServer } from "node:net";

import type { Kysely } from "kysely";
import { sql } from "kysely";
import { describe, expect, it, vi } from "vitest";

import { createTestDatabase } from "../support/postgres.js";
import { envFor, run } from "../support/programs.js";

const API = "src/entrypoints/api.ts";
const MIGRATE = "src/entrypoints/migrate.ts";

const WAIT = { timeout: 10_000, interval: 50 };

async function freePort(): Promise<number> {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  server.close();
  await once(server, "close");

  if (address === null || typeof address === "string") {
    throw new Error("The server did not get a port");
  }

  return address.port;
}

async function setUp() {
  const db = await createTestDatabase();
  const port = await freePort();

  return {
    db,
    env: { ...(await envFor(db)), HOST: "127.0.0.1", PORT: String(port) },
    url: `http://127.0.0.1:${port}`,
  };
}

async function hasStoresTable(db: Kysely<unknown>) {
  const { rows } = await sql<{ found: boolean }>`
    select to_regclass('products.stores') is not null as found
  `.execute(db);

  return rows[0]?.found;
}

describe("the entrypoints", { timeout: 20_000 }, () => {
  it("migrate, start, and finish what is under way before stopping", async () => {
    const { db, env, url } = await setUp();

    expect(await run(MIGRATE, env).exitCode).toBe(0);

    const api = run(API, env);
    await vi.waitFor(async () => {
      expect((await fetch(`${url}/ready`)).status).toBe(200);
    }, WAIT);

    // The lock leaves a real request waiting for as long as the test needs.
    const underWay = await db.transaction().execute(async (trx) => {
      await sql`lock table products.stores`.execute(trx);
      const response = fetch(`${url}/stores`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name: "Corner shop" }),
      });
      await vi.waitFor(async () => {
        const { rows } = await sql`
          select pid
          from pg_stat_activity
          where datname = current_database()
            and wait_event_type = 'Lock'
        `.execute(db);
        expect(rows).toHaveLength(1);
      }, WAIT);

      api.stop();
      await vi.waitFor(() => {
        expect(api.output()).toContain("Shutting down");
      }, WAIT);

      // In an object: a promise returned alone would be awaited here, with
      // the table still locked.
      return { response };
    });

    expect((await underWay.response).status).toBe(201);
    expect(await api.exitCode).toBe(0);
  });

  it("api starts without Postgres, and says it is not ready", async () => {
    const { env, url } = await setUp();

    // Nobody listens there.
    run(API, { ...env, PG_PORT: String(await freePort()) });

    await vi.waitFor(async () => {
      expect((await fetch(`${url}/health`)).status).toBe(200);
    }, WAIT);
    expect((await fetch(`${url}/ready`)).status).toBe(503);
  });

  it("migrate down reverts the last migration of a module", async () => {
    const { db, env } = await setUp();
    await run(MIGRATE, env).exitCode;
    expect(await hasStoresTable(db)).toBe(true);

    const program = run(MIGRATE, env, ["down", "products"]);

    expect(await program.exitCode).toBe(0);
    expect(await hasStoresTable(db)).toBe(false);
  });

  it.each([
    { name: "no module", args: ["down"] },
    { name: "a module it does not know", args: ["down", "prodcts"] },
  ])("migrate down changes nothing with $name", async ({ args }) => {
    const { db, env } = await setUp();
    await run(MIGRATE, env).exitCode;

    const program = run(MIGRATE, env, args);

    expect(await program.exitCode).toBe(1);
    expect(program.output()).toContain("products");
    expect(await hasStoresTable(db)).toBe(true);
  });

  it("migrate changes nothing when it does not know the command", async () => {
    const { db, env } = await setUp();

    const program = run(MIGRATE, env, ["dwon"]);

    expect(await program.exitCode).toBe(1);
    expect(program.output()).toContain("dwon");
    expect(await hasStoresTable(db)).toBe(false);
  });

  it.each(["api", "migrate"])(
    "%s does not start without its variables, and names them",
    async (name) => {
      const program = run(`src/entrypoints/${name}.ts`, {});

      expect(await program.exitCode).toBe(1);
      expect(program.output()).toContain("PG_HOST");
    },
  );
});
