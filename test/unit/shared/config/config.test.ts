import { describe, expect, it } from "vitest";

import { loadApiConfig, loadMigrateConfig } from "#src/shared/config/config.js";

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

describe("loadApiConfig", () => {
  it("adds the server to what the migrations read", () => {
    const config = loadApiConfig({
      ...ENV,
      PORT: "8080",
      HOST: "127.0.0.1",
      DOCS_ENABLED: "true",
    });

    expect(config).toEqual({
      ...loadMigrateConfig(ENV),
      http: { port: 8080, host: "127.0.0.1", docsEnabled: true },
    });
  });

  it("listens on every address and hides the docs by default", () => {
    const config = loadApiConfig(ENV);

    expect(config.http).toEqual({
      port: 3000,
      host: "0.0.0.0",
      docsEnabled: false,
    });
  });

  it("keeps the docs hidden when DOCS_ENABLED is the text false", () => {
    const config = loadApiConfig({ ...ENV, DOCS_ENABLED: "false" });

    expect(config.http.docsEnabled).toBe(false);
  });

  it.each([
    ["PORT", "0"],
    ["PORT", "a port"],
    ["HOST", " "],
    ["DOCS_ENABLED", "yes"],
    ["DOCS_ENABLED", ""],
    ["PG_HOST", ""],
  ])("rejects %s when it is %j", (name, value) => {
    expect(() => loadApiConfig({ ...ENV, [name]: value })).toThrow(name);
  });
});
