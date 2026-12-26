import { randomUUIDv7 } from "node:crypto";

import type { StoreIdGenerator } from "../application/store/ports.js";
import { isStoreId, type StoreId } from "../domain/store/store-id.js";

export class Uuidv7StoreIdGenerator implements StoreIdGenerator {
  public generate(): StoreId {
    const id = randomUUIDv7();

    if (!isStoreId(id)) {
      throw new Error(`Node generated an id that is not a UUIDv7: ${id}`);
    }

    return id;
  }
}
