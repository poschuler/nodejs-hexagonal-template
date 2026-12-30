import type { FastifyInstance } from "fastify";

// Below the 10 s Docker waits before it kills the process.
const SHUTDOWN_TIMEOUT_MS = 8_000;

export function shutdownOnSignals(app: FastifyInstance): void {
  // Closing waits for every connection, and clients keep theirs open to use
  // it again: an answer sent while stopping tells them to close it.
  app.addHook("onSend", async (_request, reply) => {
    if (!app.server.listening) {
      reply.header("connection", "close");
    }
  });

  // once: a second Ctrl+C ends the process at once, as Node does by default.
  for (const signal of ["SIGTERM", "SIGINT"] as const) {
    process.once(signal, () => void shutdown(app, signal));
  }
}

async function shutdown(
  app: FastifyInstance,
  signal: NodeJS.Signals,
): Promise<void> {
  app.log.info({ signal }, "Shutting down");

  const timer = setTimeout(() => {
    app.log.fatal("Shutdown timed out, forcing exit");
    process.exit(1);
  }, SHUTDOWN_TIMEOUT_MS);

  try {
    await app.close();
    app.log.info("Shutdown complete");
  } catch (error) {
    app.log.error({ err: error }, "Shutdown failed");
    process.exitCode = 1;
  } finally {
    clearTimeout(timer);
  }
}
