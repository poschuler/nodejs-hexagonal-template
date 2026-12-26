import { type Kysely, sql } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .withSchema("products")
    .createTable("products")
    .addColumn("id", "uuid", (column) => column.primaryKey())
    .addColumn("name", "text", (column) => column.notNull())
    .addColumn("store", "text", (column) => column.notNull())
    .addColumn("price_amount", "numeric", (column) => column.notNull())
    .addColumn("price_currency", "text", (column) => column.notNull())
    .addColumn("previous_price_amount", "numeric")
    .addColumn("previous_price_currency", "text")
    .addColumn("created_at", "timestamptz", (column) => column.notNull())
    .addColumn("updated_at", "timestamptz", (column) => column.notNull())
    .addColumn("version", "integer", (column) => column.notNull())
    .execute();

  // One product per name in a store, whatever the case.
  await db.schema
    .withSchema("products")
    .createIndex("products_name_store_key")
    .unique()
    .on("products")
    .expression(sql`lower(name), lower(store)`)
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.withSchema("products").dropTable("products").execute();
}
