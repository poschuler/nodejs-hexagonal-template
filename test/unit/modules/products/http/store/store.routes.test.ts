import { pino } from "pino";
import { describe, expect, it } from "vitest";

import { GetStore } from "#src/modules/products/application/store/get-store.js";
import { RegisterStore } from "#src/modules/products/application/store/register-store.js";
import { addStoreRoutes } from "#src/modules/products/http/store/store.routes.js";
import { InMemoryStoreRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-store.repository.js";
import { Uuidv7StoreIdGenerator } from "#src/modules/products/infrastructure/uuidv7-store-id-generator.js";
import { buildServer } from "#src/shared/http/build-server.js";

import { expectDocumentedAnswers } from "../../../../../support/documented-answers.js";

const NOBODY = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a06";

async function setUp() {
  const stores = new InMemoryStoreRepository();
  const app = await buildServer({
    logger: pino({ level: "silent" }),
    readinessChecks: {},
    docsEnabled: true,
  });
  expectDocumentedAnswers(app);
  addStoreRoutes(app, {
    registerStore: new RegisterStore({
      stores,
      ids: new Uuidv7StoreIdGenerator(),
      now: () => new Date("2026-12-01T10:00:00.000Z"),
    }),
    getStore: new GetStore({ stores }),
  });

  return {
    register: (payload: object) =>
      app.inject({ method: "POST", url: "/stores", payload }),
    get: (url: string) => app.inject({ url }),
    docs: () => app.inject({ url: "/docs/openapi.json" }),
  };
}

describe("POST /stores", () => {
  it("answers 201 with the store and where to find it", async () => {
    const { register } = await setUp();

    const response = await register({ name: "  Corner shop " });

    const store = response.json<{ id: string }>();
    expect(response.statusCode).toBe(201);
    expect(response.headers.location).toBe(`/stores/${store.id}`);
    expect(store).toEqual({
      id: expect.any(String),
      name: "Corner shop",
      createdAt: "2026-12-01T10:00:00.000Z",
    });
  });

  it("answers 409 when the name is taken", async () => {
    const { register } = await setUp();
    await register({ name: "Corner shop" });

    const response = await register({ name: "corner shop" });

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ code: "Store.alreadyExists" });
  });

  it("answers 422 when the name breaks a rule", async () => {
    const { register } = await setUp();

    const response = await register({ name: "" });

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code: "Store.invalidName" });
  });

  it.each([
    ["no name", {}],
    ["a name that is not a text", { name: 7 }],
  ])("answers 422 to a body with %s", async (_, body) => {
    const { register } = await setUp();

    const response = await register(body);

    expect(response.statusCode).toBe(422);
    expect(response.json()).toMatchObject({ code: "Validation.invalidBody" });
  });
});

describe("GET /stores/:id", () => {
  it("answers 200 with what the registration answered", async () => {
    const { register, get } = await setUp();
    const registered = await register({ name: "Corner shop" });

    const response = await get(String(registered.headers.location));

    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual(registered.json());
  });

  it.each([
    ["an id nobody has", NOBODY],
    ["a text that is not an id", "corner-shop"],
  ])("answers 404 to %s", async (_, id) => {
    const { get } = await setUp();

    const response = await get(`/stores/${id}`);

    expect(response.statusCode).toBe(404);
    expect(response.json()).toMatchObject({ code: "Store.notFound" });
  });
});

describe("the docs of the stores", () => {
  it("describe the store that POST /stores answers", async () => {
    const { docs } = await setUp();

    const response = await docs();

    expect(response.json()).toMatchObject({
      paths: {
        "/stores": {
          post: {
            responses: {
              201: {
                content: {
                  "application/json": {
                    schema: { required: ["id", "name", "createdAt"] },
                  },
                },
              },
            },
          },
        },
      },
    });
  });

  it.each([
    ["/stores", "post", 409],
    ["/stores", "post", 422],
    ["/stores/{id}", "get", 404],
  ])(
    "say that %s (%s) can answer %i with a problem",
    async (path, method, status) => {
      const { docs } = await setUp();

      const response = await docs();

      expect(response.json()).toMatchObject({
        paths: {
          [path]: {
            [method]: {
              responses: {
                [status]: {
                  description: expect.any(String),
                  content: {
                    "application/problem+json": {
                      schema: {
                        required: ["type", "title", "status", "detail", "code"],
                      },
                    },
                  },
                },
              },
            },
          },
        },
      });
    },
  );
});
