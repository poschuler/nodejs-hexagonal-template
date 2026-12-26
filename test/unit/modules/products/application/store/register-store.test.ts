import { assert, describe, expect, it } from "vitest";

import { RegisterStore } from "#src/modules/products/application/store/register-store.js";
import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { InMemoryStoreRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-store.repository.js";

const FIRST_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const SECOND_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a06";
const NOW = new Date("2026-12-01T10:00:00.000Z");

function setup() {
  const ids = [FIRST_ID, SECOND_ID];
  const stores = new InMemoryStoreRepository();
  const registerStore = new RegisterStore({
    stores,
    ids: {
      generate: () => {
        const id = ids.shift();
        assert(id !== undefined && isStoreId(id));
        return id;
      },
    },
    now: () => NOW,
  });

  return { stores, registerStore };
}

describe("RegisterStore", () => {
  it("creates a store with a generated id and the time", async () => {
    const { registerStore } = setup();

    const result = await registerStore.execute({ name: "Corner shop" });

    assert(result.ok);
    expect(result.value.id).toBe(FIRST_ID);
    expect(result.value.name).toBe("Corner shop");
    expect(result.value.createdAt).toEqual(NOW);
  });

  it("stores the store", async () => {
    const { stores, registerStore } = setup();

    const result = await registerStore.execute({ name: "Corner shop" });

    assert(result.ok);
    expect(await stores.findById(result.value.id)).toEqual(result.value);
  });

  it("rejects an invalid name", async () => {
    const { registerStore } = setup();

    const result = await registerStore.execute({ name: "" });

    assert(!result.ok);
    expect(result.error.code).toBe("Store.invalidName");
  });

  it("rejects a name that is taken", async () => {
    const { registerStore } = setup();
    await registerStore.execute({ name: "Corner shop" });

    const result = await registerStore.execute({ name: "Corner shop" });

    assert(!result.ok);
    expect(result.error.code).toBe("Store.alreadyExists");
  });
});
