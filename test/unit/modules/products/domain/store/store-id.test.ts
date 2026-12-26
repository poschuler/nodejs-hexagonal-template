import { randomUUIDv7 } from "node:crypto";

import { describe, expect, it } from "vitest";

import { isStoreId } from "#src/modules/products/domain/store/store-id.js";

describe("isStoreId", () => {
  it("accepts a UUIDv7", () => {
    expect(isStoreId("0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05")).toBe(true);
  });

  it("accepts what Node generates", () => {
    expect(isStoreId(randomUUIDv7())).toBe(true);
  });

  it.each([
    ["an empty string", ""],
    ["a plain text", "amazon"],
    ["a UUIDv4", "3f2b8c1e-5d4a-4e6f-8a9b-1c2d3e4f5a6b"],
  ])("rejects %s", (_, value) => {
    expect(isStoreId(value)).toBe(false);
  });
});
