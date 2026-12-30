import type { LightMyRequestResponse } from "fastify";
import { Kysely, PostgresDialect } from "kysely";
import { pino } from "pino";

import { createProductsModule } from "../src/modules/products/index.js";
import { loadMigrateConfig } from "../src/shared/config/config.js";
import { buildServer } from "../src/shared/http/build-server.js";
import { createPool } from "../src/shared/postgres/create-pool.js";

// Example data for development. The first price is the one it is registered
// with, and the others are changes.
const STORES = [
  {
    name: "Green market",
    products: [
      { name: "Coffee", currency: "PEN", prices: ["18.00", "15.00"] },
      { name: "Olive oil", currency: "PEN", prices: ["32.00", "35.00"] },
      { name: "Rice", currency: "PEN", prices: ["4.50"] },
    ],
  },
  {
    name: "Book nook",
    products: [
      { name: "Notebook", currency: "USD", prices: ["12.00", "10.00", "9.00"] },
    ],
  },
];

const config = loadMigrateConfig(process.env);
const logger = pino({ level: config.app.logLevel });
const db = new Kysely<unknown>({
  dialect: new PostgresDialect({
    pool: createPool(config.db.postgres, logger),
  }),
});

// It goes through the routes, without opening a port, so the data follows the
// same rules as any client. Only the errors are logged: a line for each request
// would hide the result.
const app = await buildServer({
  logger: logger.child({}, { level: "error" }),
  readinessChecks: {},
});
createProductsModule({ db }).addRoutes(app);

try {
  for (const store of STORES) {
    await addStore(store);
  }
} finally {
  await db.destroy();
}

async function addStore({ name, products }: (typeof STORES)[number]) {
  const response = await app.inject({
    method: "POST",
    url: "/stores",
    payload: { name },
  });

  if (response.statusCode === 409) {
    logger.info({ store: name }, "The store was already there, skipped");
    return;
  }

  const storeId = idOf("POST /stores", response);

  for (const product of products) {
    await addProduct(storeId, product);
  }

  logger.info({ store: name }, "Store added with its products");
}

async function addProduct(
  storeId: string,
  { name, currency, prices }: (typeof STORES)[number]["products"][number],
) {
  const [first, ...changes] = prices;
  const response = await app.inject({
    method: "POST",
    url: "/products",
    payload: { name, storeId, price: { amount: first, currency } },
  });
  const url = `/products/${idOf("POST /products", response)}/price`;

  for (const amount of changes) {
    const changed = await app.inject({
      method: "PUT",
      url,
      payload: { amount, currency },
    });
    idOf(`PUT ${url}`, changed);
  }
}

// The id in a good answer. Any other one stops the seed.
function idOf(request: string, response: LightMyRequestResponse): string {
  if (response.statusCode >= 400) {
    throw new Error(
      `${request} answered ${response.statusCode}: ${response.body}`,
    );
  }

  return response.json<{ id: string }>().id;
}
