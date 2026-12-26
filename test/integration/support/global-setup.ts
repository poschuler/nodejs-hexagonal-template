import { PostgreSqlContainer } from "@testcontainers/postgresql";
import type { TestProject } from "vitest/node";

import type { PostgresConfig } from "#src/shared/config/config.js";

declare module "vitest" {
  export interface ProvidedContext {
    postgres: PostgresConfig;
  }
}

// One container for the whole run: starting Postgres takes seconds, creating
// a database inside it takes milliseconds. Its data is thrown away, so it does
// not wait for the disk (fsync).
export async function setup(project: TestProject) {
  const container = await new PostgreSqlContainer("postgres:18-alpine")
    .withCommand(["postgres", "-c", "fsync=off"])
    .start();

  project.provide("postgres", {
    host: container.getHost(),
    port: container.getPort(),
    user: container.getUsername(),
    password: container.getPassword(),
    dbName: container.getDatabase(),
  });

  return async () => {
    await container.stop();
  };
}
