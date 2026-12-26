import { describe, expect, it } from "vitest";

import { ProductErrors } from "#src/modules/products/domain/product/product.errors.js";

describe("ProductErrors", () => {
  it("names the product and the store that are already taken", () => {
    expect(ProductErrors.alreadyExists("Coffee", "Corner shop")).toEqual({
      code: "Product.alreadyExists",
      detail: '"Coffee" is already registered in Corner shop.',
    });
  });
});
