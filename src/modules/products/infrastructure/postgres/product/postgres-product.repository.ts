import { type Kysely, sql } from "kysely";
import { DatabaseError } from "pg";

import { Result } from "../../../../../shared/domain/result.js";
import type { ProductId } from "../../../domain/product/product-id.js";
import {
  type ProductError,
  ProductErrors,
} from "../../../domain/product/product.errors.js";
import type { Product } from "../../../domain/product/product.js";
import type { ProductRepository } from "../../../domain/product/product.repository.js";
import type { ProductsDatabase } from "../products-database.js";
import { toDomain, toRow } from "./product.mapper.js";
import type { ProductRow } from "./product.row.js";

const UNIQUE_VIOLATION = "23505";

export class PostgresProductRepository implements ProductRepository {
  public constructor(private readonly db: Kysely<ProductsDatabase>) {}

  public async findById(id: ProductId): Promise<Product | null> {
    const { rows } = await sql<ProductRow>`
      select
        id, name, store,
        price_amount, price_currency,
        previous_price_amount, previous_price_currency,
        created_at, updated_at, version
      from products.products
      where id = ${id}
    `.execute(this.db);

    return rows[0] === undefined ? null : toDomain(rows[0]);
  }

  public async add(product: Product): Promise<Result<undefined, ProductError>> {
    const row = toRow(product);

    try {
      await sql`
        insert into products.products (
          id, name, store,
          price_amount, price_currency,
          previous_price_amount, previous_price_currency,
          created_at, updated_at, version
        )
        values (
          ${row.id}, ${row.name}, ${row.store},
          ${row.price_amount}, ${row.price_currency},
          ${row.previous_price_amount}, ${row.previous_price_currency},
          ${row.created_at}, ${row.updated_at}, ${row.version}
        )
      `.execute(this.db);
    } catch (error) {
      if (isNameTaken(error)) {
        return Result.failure(
          ProductErrors.alreadyExists(product.name, product.store),
        );
      }

      throw error;
    }

    return Result.success();
  }

  public async update(
    product: Product,
  ): Promise<Result<undefined, ProductError>> {
    const row = toRow(product);

    const { numAffectedRows } = await sql`
      update products.products
      set price_amount            = ${row.price_amount},
          price_currency          = ${row.price_currency},
          previous_price_amount   = ${row.previous_price_amount},
          previous_price_currency = ${row.previous_price_currency},
          updated_at              = ${row.updated_at},
          version                 = version + 1
      where id = ${row.id}
        and version = ${row.version}
    `.execute(this.db);

    return numAffectedRows === 1n
      ? Result.success()
      : Result.failure(ProductErrors.outdated());
  }
}

// Only the index on name and store: a repeated id breaks another one, and it
// is a bug.
function isNameTaken(error: unknown): boolean {
  return (
    error instanceof DatabaseError &&
    error.code === UNIQUE_VIOLATION &&
    error.constraint === "products_name_store_key"
  );
}
