import { InMemoryStoreRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-store.repository.js";

import { describeStoreRepositoryContract } from "../../../../../contract/modules/products/infrastructure/store-repository.contract.js";

describeStoreRepositoryContract(() => new InMemoryStoreRepository());
