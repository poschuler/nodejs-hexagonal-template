import { assert, describe, expect, it } from "vitest";

import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { Store } from "#src/modules/products/domain/store/store.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const CREATED = new Date("2026-12-01T10:00:00.000Z");

describe("Store", () => {
  describe("create", () => {
    it("keeps its id, its name and the date it was created", () => {
      const result = create("Corner shop");

      assert(result.ok);
      expect(result.value.id).toBe(ID);
      expect(result.value.name).toBe("Corner shop");
      expect(result.value.createdAt).toEqual(CREATED);
    });

    it("trims the name", () => {
      const result = create(" Corner shop  ");

      assert(result.ok);
      expect(result.value.name).toBe("Corner shop");
    });

    it("keeps one spelling of a name with accents", () => {
      const result = create("Cafe\u0301");

      assert(result.ok);
      expect(result.value.name).toBe("Caf\u00e9");
    });

    it("accepts a name at its longest", () => {
      expect(create("s".repeat(100)).ok).toBe(true);
    });

    it.each(["", "   ", "s".repeat(101), "a\0b", "a\nb", "a\ud83d"])(
      "rejects the name %j as Store.invalidName",
      (name) => {
        expect(create(name)).toEqual({
          ok: false,
          error: {
            code: "Store.invalidName",
            detail:
              "A store name must have between 1 and 100 characters, and no control characters.",
          },
        });
      },
    );
  });

  it("rehydrates a stored store as it was, without the rules of create", () => {
    assert(isStoreId(ID));

    const store = Store.rehydrate({
      id: ID,
      name: "s".repeat(101),
      createdAt: CREATED,
    });

    expect(store.name).toBe("s".repeat(101));
  });
});

function create(name: string) {
  assert(isStoreId(ID));

  return Store.create({ id: ID, name, now: CREATED });
}
