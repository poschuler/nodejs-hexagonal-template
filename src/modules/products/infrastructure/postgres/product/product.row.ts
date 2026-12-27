// A row of products.products, as pg gives it. Nothing checks it against the
// database but the integration tests: a migration that touches the table
// changes it too.
export type ProductRow = {
  readonly id: string;
  readonly name: string;
  readonly store_id: string;
  // pg reads numeric as a string, so no decimal goes through a float.
  readonly price_amount: string;
  readonly price_currency: string;
  readonly previous_price_amount: string | null;
  readonly previous_price_currency: string | null;
  readonly created_at: Date;
  readonly updated_at: Date;
  readonly version: number;
};
