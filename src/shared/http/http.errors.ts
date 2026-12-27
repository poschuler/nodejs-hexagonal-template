import {
  applicationError,
  type ErrorsOf,
} from "../domain/application-error.js";

// Errors of the HTTP layer itself: the request never reached a use case, or
// something broke on the way.
export const HttpErrors = {
  malformedJson: () =>
    applicationError(
      "Http.malformedJson",
      "The request body is not valid JSON.",
    ),
  notReady: (checks: readonly string[]) =>
    applicationError("Http.notReady", `Not ready: ${checks.join(", ")}.`),
  requestRejected: (reason: string) =>
    applicationError("Http.requestRejected", reason),
  routeNotFound: (method: string, path: string) =>
    applicationError(
      "Http.routeNotFound",
      `No route matches ${method} ${path}.`,
    ),
  unexpected: () =>
    applicationError("Http.unexpected", "An unexpected error occurred."),
} as const;

export type HttpError = ErrorsOf<typeof HttpErrors>;
