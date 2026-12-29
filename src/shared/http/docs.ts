import swagger from "@fastify/swagger";
import scalar from "@scalar/fastify-api-reference";
import type { FastifyInstance } from "fastify";

// Markdown. The errors any route can answer are explained once, here: each
// route declares only its own.
const DESCRIPTION = `
Every error is an RFC 9457 problem, and its \`code\` names what happened.
Besides the ones each route lists, any of them can answer:

| Status | When |
|---|---|
| 400 | The body or the URL cannot be read |
| 413 | The body is too large |
| 415 | The body is not sent as \`application/json\` |
| 500 | Something broke on our side |

Every answer carries an \`x-request-id\` header: quote it to report a problem.
`;

// /docs/openapi.json describes the routes added after this call; /docs/ is
// the same description as a page. A route without a schema shows little.
export async function registerDocs(app: FastifyInstance): Promise<void> {
  await app.register(swagger, {
    openapi: {
      openapi: "3.1.0",
      info: {
        title: "Products API",
        version: "1.0.0",
        description: DESCRIPTION,
      },
    },
  });
  await app.register(scalar, {
    routePrefix: "/docs",
    // Only the reference: no ads, no assistant, nothing sent to Scalar.
    configuration: {
      showDeveloperTools: "never",
      telemetry: false,
      agent: { disabled: true },
      hideClientButton: true,
    },
  });
}
