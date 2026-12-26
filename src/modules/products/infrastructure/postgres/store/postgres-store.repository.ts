import { type Kysely, sql } from "kysely";

import { Result } from "../../../../../shared/domain/result.js";
import { isUniqueViolation } from "../../../../../shared/postgres/is-unique-violation.js";
import type { StoreId } from "../../../domain/store/store-id.js";
import {
  type StoreError,
  StoreErrors,
} from "../../../domain/store/store.errors.js";
import type { Store } from "../../../domain/store/store.js";
import type { StoreRepository } from "../../../domain/store/store.repository.js";
import type { ProductsDatabase } from "../products-database.js";
import { toDomain, toRow } from "./store.mapper.js";
import type { StoreRow } from "./store.row.js";

export class PostgresStoreRepository implements StoreRepository {
  public constructor(private readonly db: Kysely<ProductsDatabase>) {}

  public async findById(id: StoreId): Promise<Store | null> {
    const { rows } = await sql<StoreRow>`
      select id, name, created_at
      from products.stores
      where id = ${id}
    `.execute(this.db);

    return rows[0] === undefined ? null : toDomain(rows[0]);
  }

  public async add(store: Store): Promise<Result<undefined, StoreError>> {
    const row = toRow(store);

    try {
      await sql`
        insert into products.stores (id, name, created_at)
        values (${row.id}, ${row.name}, ${row.created_at})
      `.execute(this.db);
    } catch (error) {
      if (isUniqueViolation(error, "stores_name_key")) {
        return Result.failure(StoreErrors.alreadyExists(store.name));
      }

      throw error;
    }

    return Result.success();
  }
}
