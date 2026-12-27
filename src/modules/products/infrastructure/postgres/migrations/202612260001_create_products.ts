import { type Kysely, sql } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    create table products.stores (
      id         uuid        primary key,
      name       text        not null,
      created_at timestamptz not null
    )
  `.execute(db);

  // One store per name, whatever the case.
  await sql`
    create unique index stores_name_key on products.stores (lower(name))
  `.execute(db);

  await sql`
    create table products.products (
      id                      uuid        primary key,
      name                    text        not null,
      store_id                uuid        not null references products.stores (id),
      price_amount            numeric     not null,
      price_currency          text        not null,
      previous_price_amount   numeric,
      previous_price_currency text,
      created_at              timestamptz not null,
      updated_at              timestamptz not null,
      version                 integer     not null
    )
  `.execute(db);

  // One product per name in a store, whatever the case. The store goes first, so
  // the index also finds the products of a store.
  await sql`
    create unique index products_store_name_key
      on products.products (store_id, lower(name))
  `.execute(db);

  // Every price a product had. The version tells the order: two changes can
  // have the same date.
  await sql`
    create table products.price_history (
      product_id uuid        not null references products.products (id),
      version    integer     not null,
      amount     numeric     not null,
      currency   text        not null,
      changed_at timestamptz not null,
      primary key (product_id, version)
    )
  `.execute(db);
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`drop table products.price_history`.execute(db);
  await sql`drop table products.products`.execute(db);
  await sql`drop table products.stores`.execute(db);
}
