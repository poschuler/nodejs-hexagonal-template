import { randomUUIDv7 } from "node:crypto";

import type { ProductIdGenerator } from "../application/ports.js";
import { isProductId, type ProductId } from "../domain/product-id.js";

export class Uuidv7ProductIdGenerator implements ProductIdGenerator {
  public generate(): ProductId {
    const id = randomUUIDv7();

    if (!isProductId(id)) {
      throw new Error(`Node generated an id that is not a UUIDv7: ${id}`);
    }

    return id;
  }
}
