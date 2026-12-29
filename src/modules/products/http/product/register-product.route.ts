import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { FastifyInstance } from "fastify";
import { Type } from "typebox";

import { sendProblem } from "../../../../shared/http/problem-details.js";
import type { RegisterProduct } from "../../application/product/register-product.js";
import { PriceRequest } from "./price.request.js";
import { statusOf, toProductResponse } from "./product.response.js";

// Only the shape. The rules live in Product and in the value objects.
const RegisterProductRequest = Type.Object({
  name: Type.String(),
  storeId: Type.String(),
  price: PriceRequest,
});

export function addRegisterProductRoute(
  app: FastifyInstance,
  registerProduct: RegisterProduct,
): void {
  app
    .withTypeProvider<TypeBoxTypeProvider>()
    .post(
      "/products",
      { schema: { body: RegisterProductRequest } },
      async (request, reply) => {
        const { name, storeId, price } = request.body;
        const result = await registerProduct.execute({
          name,
          storeId,
          amount: price.amount,
          currency: price.currency,
        });

        if (!result.ok) {
          return sendProblem(reply, statusOf(result.error), result.error);
        }

        return reply
          .code(201)
          .header("location", `/products/${result.value.id}`)
          .send(toProductResponse(result.value));
      },
    );
}
