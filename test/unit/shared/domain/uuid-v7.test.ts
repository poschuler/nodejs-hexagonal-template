import { randomUUIDv7 } from "node:crypto";

import { describe, expect, it } from "vitest";

import { isUuidV7 } from "#src/shared/domain/uuid-v7.js";

describe("isUuidV7", () => {
  it("accepts a UUIDv7", () => {
    expect(isUuidV7("0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05")).toBe(true);
  });

  it("accepts what Node generates", () => {
    expect(isUuidV7(randomUUIDv7())).toBe(true);
  });

  it.each([
    ["an empty string", ""],
    ["a plain text", "notebook"],
    ["a UUIDv4", "3f2b8c1e-5d4a-4e6f-8a9b-1c2d3e4f5a6b"],
    ["another variant", "0193e5a0-7c1b-7a2e-7f3d-2b6c8e4f1a05"],
    ["upper case", "0193E5A0-7C1B-7A2E-9F3D-2B6C8E4F1A05"],
    ["text before it", "x0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05"],
    ["text after it", "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05x"],
  ])("rejects %s", (_, value) => {
    expect(isUuidV7(value)).toBe(false);
  });
});
