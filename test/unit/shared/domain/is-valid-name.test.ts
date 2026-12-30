import { describe, expect, it } from "vitest";

import { isValidName } from "#src/shared/domain/is-valid-name.js";

describe("isValidName", () => {
  it.each([
    ["one character", "a"],
    ["exactly the maximum", "abcde"],
    ["accents and spaces", "Té ñ"],
    ["a whole emoji", "☕️ 🫖"],
  ])("accepts %s", (_case, name) => {
    expect(isValidName(name, 5)).toBe(true);
  });

  it.each([
    ["an empty name", ""],
    ["one character too many", "abcdef"],
    ["a line break", "a\nb"],
    ["a NUL", "a\0b"],
    ["half an emoji", "a\ud83e"],
  ])("rejects %s", (_case, name) => {
    expect(isValidName(name, 5)).toBe(false);
  });
});
