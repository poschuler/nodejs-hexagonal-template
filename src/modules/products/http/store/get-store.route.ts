import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { FastifyInstance } from "fastify";
import { Type } from "typebox";

import {
  problemResponse,
  sendProblem,
} from "../../../../shared/http/problem-details.js";
import type { GetStore } from "../../application/store/get-store.js";
import { statusOf, StoreResponse, toStoreResponse } from "./store.response.js";

const GetStoreParams = Type.Object({ id: Type.String() });

export function addGetStoreRoute(
  app: FastifyInstance,
  getStore: GetStore,
): void {
  app.withTypeProvider<TypeBoxTypeProvider>().get(
    "/stores/:id",
    {
      schema: {
        summary: "Read a store",
        params: GetStoreParams,
        response: {
          200: StoreResponse,
          404: problemResponse("No store has that id"),
        },
      },
    },
    async (request, reply) => {
      const result = await getStore.execute({ id: request.params.id });

      if (!result.ok) {
        return sendProblem(reply, statusOf(result.error), result.error);
      }

      return toStoreResponse(result.value);
    },
  );
}
