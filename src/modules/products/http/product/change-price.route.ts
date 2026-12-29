import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { FastifyInstance } from "fastify";
import { Type } from "typebox";

import { sendProblem } from "../../../../shared/http/problem-details.js";
import type { ChangePrice } from "../../application/product/change-price.js";
import { PriceRequest } from "./price.request.js";
import { statusOf, toProductResponse } from "./product.response.js";

const ChangePriceParams = Type.Object({ id: Type.String() });

export function addChangePriceRoute(
  app: FastifyInstance,
  changePrice: ChangePrice,
): void {
  app
    .withTypeProvider<TypeBoxTypeProvider>()
    .put(
      "/products/:id/price",
      { schema: { params: ChangePriceParams, body: PriceRequest } },
      async (request, reply) => {
        const result = await changePrice.execute({
          id: request.params.id,
          amount: request.body.amount,
          currency: request.body.currency,
        });

        if (!result.ok) {
          return sendProblem(reply, statusOf(result.error), result.error);
        }

        return toProductResponse(result.value);
      },
    );
}
