import { pino } from "pino";
import { describe, expect, it } from "vitest";

import { createPool } from "#src/shared/postgres/create-pool.js";

const CONFIG = {
  host: "db.example",
  port: 5432,
  user: "app",
  password: "s3cret",
  dbName: "prices",
};

describe("createPool", () => {
  it("logs a broken idle connection, without the client attached to the error", () => {
    const lines: string[] = [];
    const logger = pino({}, { write: (line) => lines.push(line) });
    const pool = createPool(CONFIG, logger);
    const error = Object.assign(new Error("terminating connection"), {
      code: "57P01",
      client: { password: "s3cret" },
    });

    pool.emit("error", error);

    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0] ?? "")).toMatchObject({
      level: 40,
      msg: "Idle Postgres client failed",
      err: { message: "terminating connection", code: "57P01" },
    });
    expect(lines[0]).not.toContain("s3cret");
  });
});
