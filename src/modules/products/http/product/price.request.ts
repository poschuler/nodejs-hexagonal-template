import { Type } from "typebox";

// Not a rule about money, only a cap: a longer amount could overflow the
// database, and the errors repeat what they receive.
const MAX_LENGTH = 20;

// Only the shape. The rules live in Amount, Currency and Price.
export const PriceRequest = Type.Object({
  amount: Type.String({
    maxLength: MAX_LENGTH,
    description:
      "A decimal number as text, rounded to the decimals of the currency: 19.999 becomes 20.00",
  }),
  currency: Type.String({ maxLength: MAX_LENGTH }),
});
