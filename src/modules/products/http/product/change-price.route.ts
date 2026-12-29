import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { FastifyInstance } from "fastify";
import { Type } from "typebox";

import {
  problemResponse,
  sendProblem,
} from "../../../../shared/http/problem-details.js";
import type { ChangePrice } from "../../application/product/change-price.js";
import { PriceRequest } from "./price.request.js";
import {
  ProductResponse,
  statusOf,
  toProductResponse,
} from "./product.response.js";

const ChangePriceParams = Type.Object({ id: Type.String() });

export function addChangePriceRoute(
  app: FastifyInstance,
  changePrice: ChangePrice,
): void {
  app.withTypeProvider<TypeBoxTypeProvider>().put(
    "/products/:id/price",
    {
      schema: {
        summary: "Change the price of a product",
        params: ChangePriceParams,
        body: PriceRequest,
        response: {
          200: ProductResponse,
          404: problemResponse("No product has that id"),
          409: problemResponse(
            "The product changed meanwhile: read it again and retry",
          ),
          422: problemResponse("The body or the price is not valid"),
        },
      },
    },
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
