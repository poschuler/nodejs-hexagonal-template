import type { FastifyInstance } from "fastify";
import type { Kysely } from "kysely";

import { GetPriceHistory } from "./application/price-history/get-price-history.js";
import { ChangePrice } from "./application/product/change-price.js";
import { GetProduct } from "./application/product/get-product.js";
import { RegisterProduct } from "./application/product/register-product.js";
import { GetStore } from "./application/store/get-store.js";
import { RegisterStore } from "./application/store/register-store.js";
import { addProductRoutes } from "./http/product/product.routes.js";
import { addStoreRoutes } from "./http/store/store.routes.js";
import { PostgresPriceHistory } from "./infrastructure/postgres/price-history/postgres-price-history.js";
import { PostgresProductRepository } from "./infrastructure/postgres/product/postgres-product.repository.js";
import type { ProductsDatabase } from "./infrastructure/postgres/products-database.js";
import { PostgresStoreRepository } from "./infrastructure/postgres/store/postgres-store.repository.js";
import { Uuidv7ProductIdGenerator } from "./infrastructure/uuidv7-product-id-generator.js";
import { Uuidv7StoreIdGenerator } from "./infrastructure/uuidv7-store-id-generator.js";

export { productsMigrations } from "./infrastructure/postgres/products-migrations.js";

type ProductsModuleDeps = {
  readonly db: Kysely<unknown>;
};

export type ProductsModule = {
  readonly addRoutes: (app: FastifyInstance) => void;
};

const now = () => new Date();

// The only door to this module, and the only file that picks its concrete
// pieces: everything else asks for a port. Nothing is created until it is
// called.
export function createProductsModule(deps: ProductsModuleDeps): ProductsModule {
  const db = deps.db.$extendTables<ProductsDatabase>();

  const stores = new PostgresStoreRepository(db);
  const products = new PostgresProductRepository(db);
  const history = new PostgresPriceHistory(db);

  const storeUseCases = {
    registerStore: new RegisterStore({
      stores,
      ids: new Uuidv7StoreIdGenerator(),
      now,
    }),
    getStore: new GetStore({ stores }),
  };

  const productUseCases = {
    registerProduct: new RegisterProduct({
      products,
      stores,
      ids: new Uuidv7ProductIdGenerator(),
      now,
    }),
    getProduct: new GetProduct({ products }),
    changePrice: new ChangePrice({ products, now }),
    getPriceHistory: new GetPriceHistory({ history }),
  };

  return {
    addRoutes: (app) => {
      addStoreRoutes(app, storeUseCases);
      addProductRoutes(app, productUseCases);
    },
  };
}
