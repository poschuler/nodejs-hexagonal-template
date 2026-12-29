import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { FastifyInstance } from "fastify";
import { Type } from "typebox";

import {
  problemResponse,
  sendProblem,
} from "../../../../shared/http/problem-details.js";
import type { GetProduct } from "../../application/product/get-product.js";
import {
  ProductResponse,
  statusOf,
  toProductResponse,
} from "./product.response.js";

const GetProductParams = Type.Object({ id: Type.String() });

export function addGetProductRoute(
  app: FastifyInstance,
  getProduct: GetProduct,
): void {
  app.withTypeProvider<TypeBoxTypeProvider>().get(
    "/products/:id",
    {
      schema: {
        summary: "Read a product",
        params: GetProductParams,
        response: {
          200: ProductResponse,
          404: problemResponse("No product has that id"),
        },
      },
    },
    async (request, reply) => {
      const result = await getProduct.execute({ id: request.params.id });

      if (!result.ok) {
        return sendProblem(reply, statusOf(result.error), result.error);
      }

      return toProductResponse(result.value);
    },
  );
}
