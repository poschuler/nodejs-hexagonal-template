import type { StoreId } from "../../domain/store/store-id.js";

export interface StoreIdGenerator {
  generate(): StoreId;
}
