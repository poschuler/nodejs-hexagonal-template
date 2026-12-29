import type { FastifyInstance } from "fastify";

import { sendProblem } from "../../../../shared/http/problem-details.js";
import type { GetProduct } from "../../application/product/get-product.js";
import { statusOf, toProductResponse } from "./product.response.js";

type GetProductParams = {
  readonly id: string;
};

export function addGetProductRoute(
  app: FastifyInstance,
  getProduct: GetProduct,
): void {
  app.get<{ Params: GetProductParams }>(
    "/products/:id",
    async (request, reply) => {
      const result = await getProduct.execute({ id: request.params.id });

      if (!result.ok) {
        return sendProblem(reply, statusOf(result.error), result.error);
      }

      return toProductResponse(result.value);
    },
  );
}
