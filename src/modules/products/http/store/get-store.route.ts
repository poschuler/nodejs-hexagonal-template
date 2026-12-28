import type { FastifyInstance } from "fastify";

import { sendProblem } from "../../../../shared/http/problem-details.js";
import type { GetStore } from "../../application/store/get-store.js";
import { statusOf, toStoreResponse } from "./store.response.js";

type GetStoreParams = {
  readonly id: string;
};

export function addGetStoreRoute(
  app: FastifyInstance,
  getStore: GetStore,
): void {
  app.get<{ Params: GetStoreParams }>("/stores/:id", async (request, reply) => {
    const result = await getStore.execute({ id: request.params.id });

    if (!result.ok) {
      return sendProblem(reply, statusOf(result.error), result.error);
    }

    return toStoreResponse(result.value);
  });
}
