import { assert, describe, expect, it } from "vitest";

import { GetPriceHistory } from "#src/modules/products/application/price-history/get-price-history.js";
import type { RecordedPrice } from "#src/modules/products/application/price-history/ports.js";

import { priceOf } from "../../../../../support/shared-domain.js";

const ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05";
const OTHER_ID = "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a06";
const CHANGED = recordedPrice("8.00", "2026-12-02T10:00:00.000Z");
const FIRST = recordedPrice("10.00", "2026-12-01T10:00:00.000Z");

// Only the product with ID has a history.
function setup(prices: readonly RecordedPrice[] = [CHANGED, FIRST]) {
  return new GetPriceHistory({
    history: {
      latest: (id, limit) =>
        Promise.resolve(id === ID ? prices.slice(0, limit) : []),
    },
  });
}

describe("GetPriceHistory", () => {
  it("gives the prices of the product, in the order of the history", async () => {
    const result = await setup().execute({ id: ID });

    assert(result.ok);
    expect(result.value).toHaveLength(2);
    expect(result.value[0]).toBe(CHANGED);
    expect(result.value[1]).toBe(FIRST);
  });

  it("gives 100 prices at most", async () => {
    const getPriceHistory = setup(Array.from({ length: 101 }, () => FIRST));

    const result = await getPriceHistory.execute({ id: ID });

    assert(result.ok);
    expect(result.value).toHaveLength(100);
  });

  it.each([
    ["an id nobody has", OTHER_ID],
    ["a text that is not an id", "coffee"],
  ])("answers Product.notFound to %s", async (_case, id) => {
    const result = await setup().execute({ id });

    expect(result).toEqual({
      ok: false,
      error: {
        code: "Product.notFound",
        detail: "There is no product with that id.",
      },
    });
  });
});

function recordedPrice(amount: string, since: string): RecordedPrice {
  return { price: priceOf(amount, "PEN"), since: new Date(since) };
}
