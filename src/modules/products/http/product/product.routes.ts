import type { FastifyInstance } from "fastify";

import type { GetPriceHistory } from "../../application/price-history/get-price-history.js";
import type { ChangePrice } from "../../application/product/change-price.js";
import type { GetProduct } from "../../application/product/get-product.js";
import type { RegisterProduct } from "../../application/product/register-product.js";
import { addChangePriceRoute } from "./change-price.route.js";
import { addGetPriceHistoryRoute } from "./get-price-history.route.js";
import { addGetProductRoute } from "./get-product.route.js";
import { addRegisterProductRoute } from "./register-product.route.js";

type ProductRoutesDeps = {
  readonly registerProduct: RegisterProduct;
  readonly getProduct: GetProduct;
  readonly changePrice: ChangePrice;
  readonly getPriceHistory: GetPriceHistory;
};

export function addProductRoutes(
  app: FastifyInstance,
  {
    registerProduct,
    getProduct,
    changePrice,
    getPriceHistory,
  }: ProductRoutesDeps,
): void {
  addRegisterProductRoute(app, registerProduct);
  addGetProductRoute(app, getProduct);
  addChangePriceRoute(app, changePrice);
  addGetPriceHistoryRoute(app, getPriceHistory);
}
