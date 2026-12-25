import { describe, expect, it } from "vitest";

import { loadMigrateConfig } from "#src/shared/config/config.js";

const ENV = {
  PG_HOST: "db.example",
  PG_USER: "app",
  PG_PASSWORD: " s3cret ",
  PG_NAME: "prices",
};

describe("loadMigrateConfig", () => {
  it("reads the variables into a typed object", () => {
    const config = loadMigrateConfig({
      ...ENV,
      PG_PORT: "6543",
      LOG_LEVEL: "debug",
    });

    expect(config).toEqual({
      app: { logLevel: "debug" },
      db: {
        postgres: {
          host: "db.example",
          port: 6543,
          user: "app",
          password: " s3cret ",
          dbName: "prices",
        },
      },
    });
  });

  it("has defaults only for the port and the log level", () => {
    const config = loadMigrateConfig(ENV);

    expect(config.db.postgres.port).toBe(5432);
    expect(config.app.logLevel).toBe("info");
  });

  it("reports every missing variable at once", () => {
    expect(() => loadMigrateConfig({})).toThrow(
      /PG_HOST[^]*PG_USER[^]*PG_PASSWORD[^]*PG_NAME/,
    );
  });

  it.each([
    ["PG_HOST", " "],
    ["PG_USER", " "],
    ["PG_NAME", " "],
    ["PG_PASSWORD", ""],
    ["PG_PORT", "0"],
    ["PG_PORT", "65536"],
    ["PG_PORT", "5432.5"],
    ["PG_PORT", "a port"],
    ["LOG_LEVEL", "loud"],
  ])("rejects %s when it is %j", (name, value) => {
    expect(() => loadMigrateConfig({ ...ENV, [name]: value })).toThrow(name);
  });

  it("never shows a value in the error", () => {
    const env = { ...ENV, PG_HOST: "", PG_PORT: "s3cret" };

    expect(() => loadMigrateConfig(env)).toThrow(/^(?![^]*s3cret)/);
  });
});
