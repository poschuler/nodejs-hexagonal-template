import type { TypeBoxTypeProvider } from "@fastify/type-provider-typebox";
import type { FastifyInstance } from "fastify";
import { type Static, Type } from "typebox";

import {
  problemResponse,
  sendProblem,
} from "../../../../shared/http/problem-details.js";
import type { GetPriceHistory } from "../../application/price-history/get-price-history.js";
import type { RecordedPrice } from "../../application/price-history/ports.js";
import { MoneyResponse, statusOf } from "./product.response.js";

const GetPriceHistoryParams = Type.Object({ id: Type.String() });

// Inside an object, so a field can be added next to the list without breaking
// whoever already reads it.
const PriceHistoryResponse = Type.Object(
  {
    prices: Type.Array(
      Type.Object({
        price: MoneyResponse,
        since: Type.String({ format: "date-time" }),
      }),
    ),
  },
  { description: "The latest prices, up to 100" },
);
type PriceHistoryResponse = Static<typeof PriceHistoryResponse>;

export function addGetPriceHistoryRoute(
  app: FastifyInstance,
  getPriceHistory: GetPriceHistory,
): void {
  app.withTypeProvider<TypeBoxTypeProvider>().get(
    "/products/:id/price-history",
    {
      schema: {
        summary: "Read the latest prices of a product, the newest first",
        params: GetPriceHistoryParams,
        response: {
          200: PriceHistoryResponse,
          404: problemResponse("No product has that id"),
        },
      },
    },
    async (request, reply) => {
      const result = await getPriceHistory.execute({ id: request.params.id });

      if (!result.ok) {
        return sendProblem(reply, statusOf(result.error), result.error);
      }

      return toPriceHistoryResponse(result.value);
    },
  );
}

function toPriceHistoryResponse(
  prices: readonly RecordedPrice[],
): PriceHistoryResponse {
  return {
    prices: prices.map(({ price, since }) => ({
      price: price.toJSON(),
      since: since.toISOString(),
    })),
  };
}
