import { describe, expect, it } from "vitest";

import { ProductErrors } from "#src/modules/products/domain/product/product.errors.js";

describe("ProductErrors", () => {
  it("names the product that is already taken", () => {
    expect(ProductErrors.alreadyExists("Coffee")).toEqual({
      code: "Product.alreadyExists",
      detail: '"Coffee" is already registered in that store.',
    });
  });
});
