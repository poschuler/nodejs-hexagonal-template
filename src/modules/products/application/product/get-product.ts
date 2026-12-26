import { Result } from "../../../../shared/domain/result.js";
import { isProductId } from "../../domain/product/product-id.js";
import {
  type ProductError,
  ProductErrors,
} from "../../domain/product/product.errors.js";
import type { Product } from "../../domain/product/product.js";
import type { ProductRepository } from "../../domain/product/product.repository.js";

type GetProductDeps = {
  readonly products: ProductRepository;
};

type GetProductInput = {
  readonly id: string;
};

export class GetProduct {
  public constructor(private readonly deps: GetProductDeps) {}

  public async execute(
    input: GetProductInput,
  ): Promise<Result<Product, ProductError>> {
    // Text that is not an id cannot belong to a product.
    const product = isProductId(input.id)
      ? await this.deps.products.findById(input.id)
      : null;

    return product === null
      ? Result.failure(ProductErrors.notFound())
      : Result.success(product);
  }
}
