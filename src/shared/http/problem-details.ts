import { STATUS_CODES } from "node:http";

import {
  errorCodes,
  type FastifyError,
  type FastifyInstance,
  type FastifyReply,
  type FastifyRequest,
  type FastifySchemaValidationError,
} from "fastify";
import { type Static, Type } from "typebox";

import type { ApplicationError } from "../domain/application-error.js";
import { HttpErrors } from "./http.errors.js";
import { type FieldError, ValidationErrors } from "./validation.errors.js";

// RFC 9457. "about:blank" means the status says it all: the title is its
// standard phrase, the detail explains this case and the code names it.
const ProblemDetails = Type.Object({
  type: Type.Literal("about:blank"),
  title: Type.String(),
  status: Type.Integer(),
  detail: Type.String(),
  code: Type.String(),
  errors: Type.Optional(
    Type.Array(Type.Object({ field: Type.String(), message: Type.String() })),
  ),
});
type ProblemDetails = Static<typeof ProblemDetails>;

// How a route declares one of its errors in the docs.
export function problemResponse(description: string) {
  return {
    description,
    content: { "application/problem+json": { schema: ProblemDetails } },
  };
}

// The status is the route's choice: the same error can mean 404 in one route
// and 422 in another.
export function sendProblem(
  reply: FastifyReply,
  status: number,
  error: ApplicationError & { readonly errors?: readonly FieldError[] },
): FastifyReply {
  const problem: ProblemDetails = {
    type: "about:blank",
    title: STATUS_CODES[status] ?? "Unknown Error",
    status,
    detail: error.detail,
    code: error.code,
    ...(error.errors && { errors: [...error.errors] }),
  };

  return reply.code(status).type("application/problem+json").send(problem);
}

// Answers what no route answers: unknown routes and everything thrown.
export function registerProblemDetails(app: FastifyInstance): void {
  app.setNotFoundHandler((request, reply) => {
    // Without the query string: it may carry a secret.
    const [path = ""] = request.url.split("?");
    return sendProblem(
      reply,
      404,
      HttpErrors.routeNotFound(request.method, path),
    );
  });

  app.setErrorHandler(answerThrown);
}

// Exported because Fastify does not call the error handler for a URL it
// cannot route.
export function answerThrown(
  error: unknown,
  request: FastifyRequest,
  reply: FastifyReply,
): FastifyReply {
  if (isMalformedJson(error)) {
    return sendProblem(reply, 400, HttpErrors.malformedJson());
  }

  if (isRejectedByFastify(error)) {
    if (error.validation && error.validationContext === "body") {
      return sendProblem(
        reply,
        422,
        ValidationErrors.invalidBody(error.validation.map(toFieldError)),
      );
    }

    return sendProblem(
      reply,
      error.statusCode,
      HttpErrors.requestRejected(error.message),
    );
  }

  request.log.error({ err: error }, "Unexpected error");
  return sendProblem(reply, 500, HttpErrors.unexpected());
}

function isMalformedJson(error: unknown): boolean {
  return (
    error instanceof errorCodes.FST_ERR_CTP_INVALID_JSON_BODY ||
    error instanceof errorCodes.FST_ERR_CTP_EMPTY_JSON_BODY
  );
}

// Only Fastify's own errors (their code starts with FST_) are safe to show.
// Another library's statusCode talks about its request, not about ours.
function isRejectedByFastify(
  error: unknown,
): error is FastifyError & { statusCode: number } {
  return (
    error instanceof Error &&
    "code" in error &&
    typeof error.code === "string" &&
    error.code.startsWith("FST_") &&
    "statusCode" in error &&
    typeof error.statusCode === "number" &&
    error.statusCode >= 400 &&
    error.statusCode < 500
  );
}

// "/price/amount" becomes "price.amount"; the whole body is "".
function toFieldError({
  instancePath,
  message = "is invalid",
}: FastifySchemaValidationError): FieldError {
  return { field: instancePath.slice(1).replaceAll("/", "."), message };
}
