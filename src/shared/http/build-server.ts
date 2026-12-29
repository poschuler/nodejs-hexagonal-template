import { randomUUID } from "node:crypto";

import { TypeBoxValidatorCompiler } from "@fastify/type-provider-typebox";
import Fastify, {
  type FastifyBaseLogger,
  type FastifyInstance,
  LogController,
} from "fastify";

import { registerDocs } from "./docs.js";
import { PROBE_PATHS, type ReadinessCheck, registerProbes } from "./probes.js";
import { answerThrown, registerProblemDetails } from "./problem-details.js";

export type { ReadinessCheck } from "./probes.js";

// Below the timeout of the container's healthcheck, so /ready always answers.
const READINESS_TIMEOUT_MS = 2_000;

export type ServerOptions = {
  readonly logger: FastifyBaseLogger;
  readonly readinessChecks: Readonly<Record<string, ReadinessCheck>>;
  readonly readinessTimeoutMs?: number;
  // Publishes the API reference under /docs.
  readonly docsEnabled?: boolean;
};

// Builds the server without listening: the entrypoint opens the port and the
// tests send requests without one.
// Async because the docs must be loaded before the routes: one added earlier
// would be missing from them, without any error.
export async function buildServer({
  logger,
  readinessChecks,
  readinessTimeoutMs = READINESS_TIMEOUT_MS,
  docsEnabled = false,
}: ServerOptions): Promise<FastifyInstance> {
  const app = Fastify({
    loggerInstance: logger,
    requestIdHeader: "x-request-id",
    genReqId: () => randomUUID(),
    // Probes arrive every few seconds: only their failures are logged.
    logController: new LogController({
      disableRequestLogging: (request) => PROBE_PATHS.includes(request.url),
    }),
    // A broken URL, or an id over 100 characters, is answered before any hook
    // or error handler runs.
    frameworkErrors: (error, request, reply) => {
      reply.header("x-request-id", request.id);
      answerThrown(error, request, reply);
    },
  });

  // Only JSON. Otherwise a JSON body sent without its content type arrives as
  // a plain text, and the answer blames its shape.
  app.removeContentTypeParser("text/plain");

  // Checks bodies as they are. Fastify's default would turn 7 into "7".
  app.setValidatorCompiler(TypeBoxValidatorCompiler);

  app.addHook("onRequest", async (request, reply) => {
    reply.header("x-request-id", request.id);
  });

  registerProblemDetails(app);

  if (docsEnabled) {
    await registerDocs(app);
  }

  registerProbes(app, readinessChecks, readinessTimeoutMs);

  return app;
}
