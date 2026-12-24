// A UUIDv7 in its canonical lower case, so each product has one spelling of
// its id. The brand exists only for the compiler: no other string passes for
// a ProductId.
export type ProductId = string & { readonly __brand: "ProductId" };

const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

// The only way to turn a string into a ProductId.
export function isProductId(value: string): value is ProductId {
  return UUID_V7.test(value);
}
