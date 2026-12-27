import { TypeBoxValidatorCompiler } from "@fastify/type-provider-typebox";
import Fastify from "fastify";
import { Type } from "typebox";
import { describe, expect, it } from "vitest";

import { applicationError } from "#src/shared/domain/application-error.js";
import {
  registerProblemDetails,
  sendProblem,
} from "#src/shared/http/problem-details.js";

const Seat = Type.Object({
  row: Type.String(),
  price: Type.Object({ amount: Type.String(), currency: Type.String() }),
});

function setUp() {
  const logs: string[] = [];
  const app = Fastify({
    logger: {
      level: "error",
      stream: { write: (line: string) => logs.push(line) },
    },
    bodyLimit: 100,
    genReqId: () => "request-1",
  });
  app.setValidatorCompiler(TypeBoxValidatorCompiler);
  registerProblemDetails(app);

  app.post("/seats", { schema: { body: Seat } }, (_request, reply) =>
    reply.send(),
  );
  app.get("/taken", async (_request, reply) =>
    sendProblem(reply, 409, applicationError("Seat.taken", "Seat 4 is taken.")),
  );
  app.get("/bug", async () => {
    throw new Error("password=secret");
  });
  app.get("/outside", async () => {
    throw Object.assign(new Error("password=secret"), {
      code: "REMOTE_NOT_FOUND",
      statusCode: 404,
    });
  });
  // Fastify refuses to send an object as plain text: our mistake, not theirs.
  app.get("/misuse", (_request, reply) => reply.type("text/plain").send({}));
  app.get(
    "/search",
    { schema: { querystring: Type.Object({ row: Type.String() }) } },
    (_request, reply) => reply.send(),
  );

  return { app, logs };
}

describe("problem details", () => {
  it("answers an expected error with the status the route chose", async () => {
    const { app } = setUp();

    const response = await app.inject({ url: "/taken" });

    expect(response.statusCode).toBe(409);
    expect(response.headers["content-type"]).toBe(
      "application/problem+json; charset=utf-8",
    );
    expect(response.json()).toEqual({
      type: "about:blank",
      title: "Conflict",
      status: 409,
      detail: "Seat 4 is taken.",
      code: "Seat.taken",
    });
  });

  it("answers an unknown route with 404, without the query string", async () => {
    const { app } = setUp();

    const response = await app.inject({ url: "/nope?token=secret" });

    expect(response.statusCode).toBe(404);
    expect(response.json()).toEqual({
      type: "about:blank",
      title: "Not Found",
      status: 404,
      detail: "No route matches GET /nope.",
      code: "Http.routeNotFound",
    });
  });

  it.each([
    ["broken JSON", "{"],
    ["an empty body", ""],
  ])("answers %s with 400", async (_, payload) => {
    const { app } = setUp();

    const response = await app.inject({
      method: "POST",
      url: "/seats",
      headers: { "content-type": "application/json" },
      payload,
    });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toEqual({
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      detail: "The request body is not valid JSON.",
      code: "Http.malformedJson",
    });
  });

  it("answers a body with the wrong shape with 422 and every problem", async () => {
    const { app } = setUp();

    const response = await app.inject({
      method: "POST",
      url: "/seats",
      payload: { row: 7, price: { amount: 4.5 } },
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toEqual({
      type: "about:blank",
      title: "Unprocessable Entity",
      status: 422,
      detail: "The request body is invalid.",
      code: "Validation.invalidBody",
      errors: [
        { field: "row", message: "must be string" },
        {
          field: "price",
          message: "must have required properties currency",
        },
        { field: "price.amount", message: "must be string" },
      ],
    });
  });

  it("does not blame the body for a wrong query string", async () => {
    const { app } = setUp();

    const response = await app.inject({ url: "/search" });

    expect(response.statusCode).toBe(400);
    expect(response.json()).toMatchObject({ code: "Http.requestRejected" });
  });

  it("names no field when the whole body is wrong", async () => {
    const { app } = setUp();

    const response = await app.inject({
      method: "POST",
      url: "/seats",
      payload: [],
    });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({
      errors: [{ field: "", message: "must be object" }],
    });
  });

  it.each([
    ["a body that is not JSON", 415, "text/xml", "<seat/>"],
    ["a body too large", 413, "application/json", `"${"a".repeat(100)}"`],
  ])(
    "keeps the status Fastify gives to %s",
    async (_, status, contentType, payload) => {
      const { app } = setUp();

      const response = await app.inject({
        method: "POST",
        url: "/seats",
        headers: { "content-type": contentType },
        payload,
      });

      expect(response.statusCode).toBe(status);
      expect(response.json()).toMatchObject({
        status,
        code: "Http.requestRejected",
      });
    },
  );

  it.each([
    ["a bug", "/bug"],
    ["an error from outside that carries a status", "/outside"],
    ["a mistake of ours that Fastify reports", "/misuse"],
  ])("answers %s with 500 and hides the cause", async (_, url) => {
    const { app } = setUp();

    const response = await app.inject({ url });

    expect(response.statusCode).toBe(500);
    expect(response.json()).toEqual({
      type: "about:blank",
      title: "Internal Server Error",
      status: 500,
      detail: "An unexpected error occurred.",
      code: "Http.unexpected",
    });
  });

  it("logs the cause of an unexpected error with the request id", async () => {
    const { app, logs } = setUp();

    await app.inject({ url: "/bug" });

    expect(logs.map((line): unknown => JSON.parse(line))).toMatchObject([
      { reqId: "request-1", err: { message: "password=secret" } },
    ]);
  });
});
