import type { FastifyInstance } from "fastify";

import type { GetStore } from "../../application/store/get-store.js";
import type { RegisterStore } from "../../application/store/register-store.js";
import { addGetStoreRoute } from "./get-store.route.js";
import { addRegisterStoreRoute } from "./register-store.route.js";

type StoreRoutesDeps = {
  readonly registerStore: RegisterStore;
  readonly getStore: GetStore;
};

export function addStoreRoutes(
  app: FastifyInstance,
  { registerStore, getStore }: StoreRoutesDeps,
): void {
  addRegisterStoreRoute(app, registerStore);
  addGetStoreRoute(app, getStore);
}
