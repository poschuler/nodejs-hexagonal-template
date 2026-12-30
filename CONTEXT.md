# Products

Follows the price of the products that stores sell.

## Language

**Store**:
Who sells products. Its name is unique, whatever the case, and never changes.
_Avoid_: shop, seller, merchant

**Product**:
Something one Store sells, whose Price is followed. The same thing sold in two
Stores is two Products. Its name is unique in its Store, whatever the case, and
never changes.
_Avoid_: item, article

**Price**:
What a Product costs: Money that is never negative. Zero is a Price.
_Avoid_: cost, value

**Previous Price**:
The Price a Product had right before the current one. There is none until the
first change.
_Avoid_: old price, original price

**Price Drop**:
How much the last change lowered the Price. There is none if the Price went up
or never changed.
_Avoid_: discount, offer

**Price History**:
The Prices a Product has had, each with the moment it began. The current one is
part of it.
_Avoid_: price log, audit

**Money**:
An Amount in a Currency, rounded to the decimals of that Currency. It can be
negative, like the difference between two Prices.

**Amount**:
An exact decimal number, with no Currency.
_Avoid_: value, number

**Currency**:
One of the currencies we support, with its decimals. A Product keeps the
Currency of its first Price.

### Operations

**Register**:
Adding a new Store or Product.
_Avoid_: create, insert

**Change the Price**:
Giving a Product a new Price. The same Price again is not a change: nothing is
stored, and the history does not grow.
_Avoid_: update, edit
