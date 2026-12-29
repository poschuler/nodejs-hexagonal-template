import type { FastifyInstance } from "fastify";

import { HttpErrors } from "./http.errors.js";
import { sendProblem } from "./problem-details.js";

// Resolves when the dependency works and rejects with the reason when not.
export type ReadinessCheck = () => Promise<void>;

export const PROBE_PATHS: readonly string[] = ["/health", "/ready"];

// For Docker, not for whoever uses the API: they stay out of the docs.
const HIDDEN = { schema: { hide: true } };

export function registerProbes(
  app: FastifyInstance,
  checks: Readonly<Record<string, ReadinessCheck>>,
  timeoutMs: number,
): void {
  // The process is up. It checks no dependency: restarting this process would
  // not repair them.
  app.get("/health", HIDDEN, async () => ({ status: "ok" }));

  // The dependencies work, so this process can receive traffic.
  app.get("/ready", HIDDEN, async (request, reply) => {
    const failed: string[] = [];

    await Promise.all(
      Object.entries(checks).map(async ([name, check]) => {
        try {
          await withTimeout(check(), timeoutMs);
        } catch (error) {
          request.log.warn({ err: error, check: name }, "Not ready");
          failed.push(name);
        }
      }),
    );

    if (failed.length > 0) {
      return sendProblem(reply, 503, HttpErrors.notReady(failed));
    }

    return { status: "ready" };
  });
}

// Stops waiting, not the work itself: a promise cannot be cancelled.
async function withTimeout(work: Promise<void>, ms: number): Promise<void> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => {
      reject(new Error(`No answer after ${ms} ms.`));
    }, ms);
  });

  try {
    await Promise.race([work, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
