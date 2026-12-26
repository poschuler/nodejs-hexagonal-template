import path from "node:path";

import type { ModuleMigrations } from "../../../../shared/postgres/migrations.js";

export const productsMigrations: ModuleMigrations = {
  schema: "products",
  folder: path.join(import.meta.dirname, "migrations"),
};
