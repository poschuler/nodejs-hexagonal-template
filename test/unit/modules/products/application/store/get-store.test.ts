import { assert, describe, expect, it } from "vitest";

import { GetStore } from "#src/modules/products/application/store/get-store.js";
import { isStoreId } from "#src/modules/products/domain/store/store-id.js";
import { Store } from "#src/modules/products/domain/store/store.js";
import { InMemoryStoreRepository } from "#src/modules/products/infrastructure/in-memory/in-memory-store.repository.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const OTHER_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a06";

async function setup() {
  assert(isStoreId(ID));
  const store = Store.create({
    id: ID,
    name: "Corner shop",
    now: new Date("2026-12-01T10:00:00.000Z"),
  });
  assert(store.ok);

  const stores = new InMemoryStoreRepository();
  await stores.add(store.value);

  return { store: store.value, getStore: new GetStore({ stores }) };
}

describe("GetStore", () => {
  it("gives the store with that id", async () => {
    const { store, getStore } = await setup();

    const result = await getStore.execute({ id: ID });

    expect(result).toEqual({ ok: true, value: store });
  });

  it.each([
    ["an id nobody has", OTHER_ID],
    ["a text that is not an id", "corner-shop"],
  ])("answers Store.notFound to %s", async (_case, id) => {
    const { getStore } = await setup();

    const result = await getStore.execute({ id });

    expect(result).toEqual({
      ok: false,
      error: {
        code: "Store.notFound",
        detail: "There is no store with that id.",
      },
    });
  });
});
