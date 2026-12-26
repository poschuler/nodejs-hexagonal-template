import { describe, expect, it } from "vitest";

import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { Uuidv7StoreIdGenerator } from "#src/modules/products/infrastructure/uuidv7-store-id-generator.js";

describe("Uuidv7StoreIdGenerator", () => {
  it("generates store ids", () => {
    expect(isStoreId(new Uuidv7StoreIdGenerator().generate())).toBe(true);
  });

  it("generates a different id each time", () => {
    const generator = new Uuidv7StoreIdGenerator();

    expect(generator.generate()).not.toBe(generator.generate());
  });
});
