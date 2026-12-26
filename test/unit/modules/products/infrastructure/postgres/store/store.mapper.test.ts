import { describe, expect, it } from "vitest";

import {
  toDomain,
  toRow,
} from "#src/modules/products/infrastructure/postgres/store/store.mapper.js";
import type { StoreRow } from "#src/modules/products/infrastructure/postgres/store/store.row.js";

const ROW: StoreRow = {
  id: "0193e5a0-7c1b-7a2e-9f3d-2b6c8e4f1a05",
  name: "Corner shop",
  created_at: new Date("2026-12-01T10:00:00.000Z"),
};

describe("toDomain", () => {
  it("builds the store the row describes", () => {
    const store = toDomain(ROW);

    expect(store.id).toBe(ROW.id);
    expect(store.name).toBe("Corner shop");
    expect(store.createdAt).toEqual(ROW.created_at);
  });

  it("throws on an id that is not a UUIDv7", () => {
    expect(() => toDomain({ ...ROW, id: "42" })).toThrow(
      /^Unreadable store row 42/,
    );
  });
});

describe("toRow", () => {
  it("gives back the row of a store", () => {
    expect(toRow(toDomain(ROW))).toEqual(ROW);
  });
});
