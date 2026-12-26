// A row of products.stores, as pg gives it. Nothing checks it against the
// database but the integration tests: a migration that touches the table
// changes it too.
export type StoreRow = {
  readonly id: string;
  readonly name: string;
  readonly created_at: Date;
};
