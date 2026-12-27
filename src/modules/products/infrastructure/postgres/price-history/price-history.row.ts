// A row of products.price_history, as pg gives it.
export type PriceHistoryRow = {
  readonly product_id: string;
  readonly version: number;
  // pg reads numeric as a string, so no decimal goes through a float.
  readonly amount: string;
  readonly currency: string;
  readonly changed_at: Date;
};
