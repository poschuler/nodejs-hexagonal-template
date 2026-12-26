import { randomUUIDv7 } from "node:crypto";

import { assert, describe, expect, it } from "vitest";

import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { Store } from "#src/modules/products/domain/store/store.js";
import type { StoreRepository } from "#src/modules/products/domain/store/store.repository.js";

const CREATED = new Date("2026-12-01T10:00:00.000Z");

// The behaviour every StoreRepository must have. Each implementation runs it
// from its own test file: the in-memory one in test/unit, the Postgres one in
// test/integration.
export function describeStoreRepositoryContract(
  createRepository: () => StoreRepository | Promise<StoreRepository>,
): void {
  describe("StoreRepository contract", () => {
    it("finds nothing for an id that was never added", async () => {
      const repository = await createRepository();
      await repository.add(newStore("Market"));

      expect(await repository.findById(newStore().id)).toBeNull();
    });

    it("gives back each added store as it was", async () => {
      const repository = await createRepository();
      const shop = newStore("Corner shop");
      const market = newStore("Market");

      expect(await repository.add(shop)).toEqual({ ok: true });
      expect(await repository.add(market)).toEqual({ ok: true });

      expect(await repository.findById(shop.id)).toEqual(shop);
      expect(await repository.findById(market.id)).toEqual(market);
    });

    it("rejects a name that is taken, whatever the case", async () => {
      const repository = await createRepository();
      await repository.add(newStore("Corner shop"));
      const repeated = newStore("corner SHOP");

      expect(await repository.add(repeated)).toEqual({
        ok: false,
        error: {
          code: "Store.alreadyExists",
          detail: 'There is already a store named "corner SHOP".',
        },
      });
      expect(await repository.findById(repeated.id)).toBeNull();
    });

    it("throws on a repeated id, a bug in the caller", async () => {
      const repository = await createRepository();
      const store = newStore("Corner shop");
      await repository.add(store);

      await expect(
        repository.add(newStore("Market", store.id)),
      ).rejects.toThrow(/duplicate/i);
    });

    it("accepts one of several additions at once", async () => {
      const repository = await createRepository();
      const stores = ["Corner shop", "CORNER SHOP", "corner shop"].map((name) =>
        newStore(name),
      );

      const results = await Promise.all(
        stores.map((store) => repository.add(store)),
      );

      expect(results.filter(({ ok }) => ok)).toHaveLength(1);
    });
  });
}

function newStore(name = "Corner shop", id: string = randomUUIDv7()): Store {
  assert(isStoreId(id));
  const result = Store.create({ id, name, now: CREATED });
  assert(result.ok);
  return result.value;
}
