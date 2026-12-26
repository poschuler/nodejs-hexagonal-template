import { describe, expect, it } from "vitest";

import { isProductId } from "#src/modules/products/domain/product/product-id.js";
import { Uuidv7ProductIdGenerator } from "#src/modules/products/infrastructure/uuidv7-product-id-generator.js";

describe("Uuidv7ProductIdGenerator", () => {
  it("generates product ids", () => {
    expect(isProductId(new Uuidv7ProductIdGenerator().generate())).toBe(true);
  });

  it("generates a different id each time", () => {
    const generator = new Uuidv7ProductIdGenerator();

    expect(generator.generate()).not.toBe(generator.generate());
  });
});
