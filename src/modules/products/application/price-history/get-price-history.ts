import { Result } from "../../../../shared/domain/result.js";
import { isProductId } from "../../domain/product/product-id.js";
import {
  type ProductError,
  ProductErrors,
} from "../../domain/product/product.errors.js";
import type { PriceHistory, RecordedPrice } from "./ports.js";

const MAX_PRICES = 100;

type GetPriceHistoryDeps = {
  readonly history: PriceHistory;
};

type GetPriceHistoryInput = {
  readonly id: string;
};

export class GetPriceHistory {
  public constructor(private readonly deps: GetPriceHistoryDeps) {}

  public async execute(
    input: GetPriceHistoryInput,
  ): Promise<Result<readonly RecordedPrice[], ProductError>> {
    // Text that is not an id cannot belong to a product.
    const prices = isProductId(input.id)
      ? await this.deps.history.latest(input.id, MAX_PRICES)
      : [];

    return prices.length === 0
      ? Result.failure(ProductErrors.notFound())
      : Result.success(prices);
  }
}
