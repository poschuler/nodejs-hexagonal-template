import type { FastifyInstance } from "fastify";

import { sendProblem } from "../../../../shared/http/problem-details.js";
import type { GetPriceHistory } from "../../application/price-history/get-price-history.js";
import type { RecordedPrice } from "../../application/price-history/ports.js";
import { type MoneyResponse, statusOf } from "./product.response.js";

type GetPriceHistoryParams = {
  readonly id: string;
};

// The newest first. Inside an object, so a field can be added next to the
// list without breaking whoever already reads it.
type PriceHistoryResponse = {
  readonly prices: readonly {
    readonly price: MoneyResponse;
    readonly since: string;
  }[];
};

export function addGetPriceHistoryRoute(
  app: FastifyInstance,
  getPriceHistory: GetPriceHistory,
): void {
  app.get<{ Params: GetPriceHistoryParams }>(
    "/products/:id/price-history",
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
