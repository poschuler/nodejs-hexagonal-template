import { pino } from "pino";
import { Type } from "typebox";
import { describe, expect, it } from "vitest";

import {
  buildServer,
  type ReadinessCheck,
} from "#src/shared/http/build-server.js";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

const passing: ReadinessCheck = async () => {};
const failing: ReadinessCheck = async () => {
  throw new Error("Connection refused");
};
const hanging: ReadinessCheck = () => new Promise(() => {});

async function setUp(readinessChecks: Record<string, ReadinessCheck> = {}) {
  const logs: string[] = [];
  const app = await buildServer({
    logger: pino({}, { write: (line: string) => logs.push(line) }),
    readinessChecks,
    readinessTimeoutMs: 10,
  });

  return { app, logs };
}

describe("buildServer", () => {
  it("is alive even when a dependency is down", async () => {
    const { app } = await setUp({ postgres: failing });

    const response = await app.inject({ url: "/health" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
  });

  it("is ready when every check passes", async () => {
    const { app } = await setUp({ postgres: passing });

    const response = await app.inject({ url: "/ready" });

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ready" });
  });

  it("is not ready while a check fails or does not answer in time", async () => {
    const { app } = await setUp({
      postgres: failing,
      queue: passing,
      cache: hanging,
    });

    const response = await app.inject({ url: "/ready" });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      type: "about:blank",
      title: "Service Unavailable",
      status: 503,
      detail: "Not ready: postgres, cache.",
      code: "Http.notReady",
    });
  });

  it("logs a probe only when something is wrong, with the cause", async () => {
    const { app, logs } = await setUp({ postgres: failing });

    await app.inject({ url: "/health" });
    await app.inject({ url: "/ready" });

    expect(logs.map((line): unknown => JSON.parse(line))).toMatchObject([
      { level: 40, check: "postgres", err: { message: "Connection refused" } },
    ]);
  });

  it.each(["/health", "/nope", "/%ZZ"])(
    "answers %s with a new request id",
    async (url) => {
      const { app } = await setUp();

      const first = await app.inject({ url });
      const second = await app.inject({ url });

      expect(first.headers["x-request-id"]).toMatch(UUID);
      expect(second.headers["x-request-id"]).toMatch(UUID);
      expect(first.headers["x-request-id"]).not.toBe(
        second.headers["x-request-id"],
      );
    },
  );

  it("keeps the request id it receives", async () => {
    const { app } = await setUp();

    const response = await app.inject({
      url: "/health",
      headers: { "x-request-id": "abc-123" },
    });

    expect(response.headers["x-request-id"]).toBe("abc-123");
  });

  it("answers a broken URL with a problem", async () => {
    const { app } = await setUp();

    const response = await app.inject({ url: "/%ZZ" });

    expect(response.statusCode).toBe(400);
    expect(response.headers["content-type"]).toBe(
      "application/problem+json; charset=utf-8",
    );
    expect(response.json()).toMatchObject({
      status: 400,
      code: "Http.requestRejected",
    });
  });

  it("does not turn a number into a text", async () => {
    const { app } = await setUp();
    app.post(
      "/seats",
      { schema: { body: Type.Object({ row: Type.String() }) } },
      (_request, reply) => reply.send(),
    );

    const response = await app.inject({
      method: "POST",
      url: "/seats",
      payload: { row: 7 },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code: "Validation.invalidBody" });
  });

  it("answers 415 to a body sent as plain text", async () => {
    const { app } = await setUp();
    app.post("/seats", (_request, reply) => reply.send());

    const response = await app.inject({
      method: "POST",
      url: "/seats",
      headers: { "content-type": "text/plain" },
      payload: '{ "row": "A" }',
    });

    expect(response.statusCode).toBe(415);
    expect(response.json()).toMatchObject({ code: "Http.requestRejected" });
  });

  it.each(["/docs/", "/docs/openapi.json"])(
    "does not serve %s unless it is asked to",
    async (url) => {
      const { app } = await setUp();

      const response = await app.inject({ url });

      expect(response.statusCode).toBe(404);
    },
  );

  it("serves the reference of the API as a page", async () => {
    const app = await buildServer({
      logger: pino({ level: "silent" }),
      readinessChecks: {},
      docsEnabled: true,
    });

    const response = await app.inject({ url: "/docs/" });

    expect(response.statusCode).toBe(200);
    expect(response.headers["content-type"]).toContain("text/html");
  });

  it("describes the routes of the API, without the probes", async () => {
    const app = await buildServer({
      logger: pino({ level: "silent" }),
      readinessChecks: {},
      docsEnabled: true,
    });
    app.post(
      "/seats",
      { schema: { body: Type.Object({ row: Type.String() }) } },
      (_request, reply) => reply.send(),
    );

    const response = await app.inject({ url: "/docs/openapi.json" });

    expect(response.statusCode).toBe(200);
    const { openapi, paths } = response.json<{
      openapi: string;
      paths: Record<string, unknown>;
    }>();
    expect(openapi).toBe("3.1.0");
    expect(Object.keys(paths)).toEqual(["/seats"]);
  });
});
