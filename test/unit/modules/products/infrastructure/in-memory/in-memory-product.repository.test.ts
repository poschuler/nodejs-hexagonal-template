import { InMemoryProductRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-product.repository.js";

import { describePriceHistoryContract } from "../../../../../contract/modules/products/infrastructure/price-history.contract.js";
import { describeProductRepositoryContract } from "../../../../../contract/modules/products/infrastructure/product-repository.contract.js";

describeProductRepositoryContract(() => new InMemoryProductRepository());

describePriceHistoryContract(() => {
  const products = new InMemoryProductRepository();

  return { products, history: products };
});
