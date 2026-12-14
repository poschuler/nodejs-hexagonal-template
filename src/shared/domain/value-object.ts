export type EqualityComponent =
  | string
  | number
  | boolean
  | Date
  | ValueObject
  | null
  | undefined;

// Equality by value: two value objects are equal when they are of the same
// class and their components are equal, position by position. Immutability
// is up to each subclass, which freezes itself in its constructor.
export abstract class ValueObject {
  protected abstract equalityComponents(): readonly EqualityComponent[];

  public equals(other: unknown): boolean {
    if (!(other instanceof ValueObject)) {
      return false;
    }

    if (other.constructor !== this.constructor) {
      return false;
    }

    const left = this.equalityComponents();
    const right = other.equalityComponents();

    if (left.length !== right.length) {
      return false;
    }

    return left.every((value, index) => equalsComponent(value, right[index]));
  }
}

// A nested value object compares through its own equals, and a Date by its
// time; everything else with ===.
function equalsComponent(
  left: EqualityComponent,
  right: EqualityComponent,
): boolean {
  if (left instanceof ValueObject && right instanceof ValueObject) {
    return left.equals(right);
  }

  if (left instanceof Date && right instanceof Date) {
    return left.getTime() === right.getTime();
  }

  return left === right;
}
