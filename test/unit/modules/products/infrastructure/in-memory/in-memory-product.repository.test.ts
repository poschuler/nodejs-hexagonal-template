import { InMemoryProductRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-product.repository.js";

import { describeProductRepositoryContract } from "../../../../../contract/modules/products/infrastructure/product-repository.contract.js";

describeProductRepositoryContract(() => new InMemoryProductRepository());
