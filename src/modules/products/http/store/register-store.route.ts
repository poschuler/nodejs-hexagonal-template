import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { FastifyInstance } from "fastify";
import { Type } from "typebox";

import { sendProblem } from "../../../../shared/http/problem-details.js";
import type { RegisterStore } from "../../application/store/register-store.js";
import { statusOf, toStoreResponse } from "./store.response.js";

// Only the shape. The rules of a name live in Store.
const RegisterStoreRequest = Type.Object({ name: Type.String() });

export function addRegisterStoreRoute(
  app: FastifyInstance,
  registerStore: RegisterStore,
): void {
  app
    .withTypeProvider<TypeBoxTypeProvider>()
    .post(
      "/stores",
      { schema: { body: RegisterStoreRequest } },
      async (request, reply) => {
        const result = await registerStore.execute({ name: request.body.name });

        if (!result.ok) {
          return sendProblem(reply, statusOf(result.error), result.error);
        }

        return reply
          .code(201)
          .header("location", `/stores/${result.value.id}`)
          .send(toStoreResponse(result.value));
      },
    );
}
