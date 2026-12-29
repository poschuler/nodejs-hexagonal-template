import type { FastifyInstance } from "fastify";
import { expect, onTestFinished } from "vitest";

// Fails the test that calls it if a route answers a status its docs do not
// declare. Call it before adding the routes.
export function expectDocumentedAnswers(app: FastifyInstance): void {
  const undocumented: string[] = [];

  app.addHook("onResponse", async ({ method, routeOptions }, reply) => {
    const { url, schema } = routeOptions;
    const declared = Object.keys(schema?.response ?? {});

    if (!schema?.hide && !declared.includes(String(reply.statusCode))) {
      undocumented.push(`${method} ${url} ${reply.statusCode}`);
    }
  });

  onTestFinished(() => {
    expect(undocumented).toEqual([]);
  });
}
