import { describe, expect, it } from "vitest";

import {
  type EqualityComponent,
  ValueObject,
} from "#src/shared/domain/value-object.js";

// Minimal value objects that exercise each path of equals().
class Point extends ValueObject {
  public constructor(
    public readonly x: number,
    public readonly y: number,
  ) {
    super();
  }

  protected equalityComponents(): readonly EqualityComponent[] {
    return [this.x, this.y];
  }
}

class OtherPoint extends Point {}

class Segment extends ValueObject {
  public constructor(
    public readonly from: Point,
    public readonly to: Point,
  ) {
    super();
  }

  protected equalityComponents(): readonly EqualityComponent[] {
    return [this.from, this.to];
  }
}

class Moment extends ValueObject {
  public constructor(public readonly at: Date) {
    super();
  }

  protected equalityComponents(): readonly EqualityComponent[] {
    return [this.at];
  }
}

class Tags extends ValueObject {
  public constructor(public readonly tags: readonly string[]) {
    super();
  }

  protected equalityComponents(): readonly EqualityComponent[] {
    return this.tags;
  }
}

describe("ValueObject", () => {
  it("is equal when the class and every component are equal", () => {
    expect(new Point(1, 2).equals(new Point(1, 2))).toBe(true);
    expect(new Point(1, 2).equals(new Point(1, 3))).toBe(false);
  });

  it("is never equal to something that is not a value object", () => {
    expect(new Point(1, 2).equals({ x: 1, y: 2 })).toBe(false);
    expect(new Point(1, 2).equals(null)).toBe(false);
  });

  it("is never equal to another class, even with the same components", () => {
    expect(new Point(1, 2).equals(new OtherPoint(1, 2))).toBe(false);
  });

  it("compares a nested value object through its own equals", () => {
    const segment = new Segment(new Point(0, 0), new Point(1, 1));

    expect(segment.equals(new Segment(new Point(0, 0), new Point(1, 1)))).toBe(
      true,
    );
    expect(segment.equals(new Segment(new Point(0, 0), new Point(2, 2)))).toBe(
      false,
    );
  });

  it("compares dates by their time, not by reference", () => {
    const at = "2026-12-13T12:00:00.000Z";

    expect(new Moment(new Date(at)).equals(new Moment(new Date(at)))).toBe(
      true,
    );
    expect(new Moment(new Date(at)).equals(new Moment(new Date(0)))).toBe(
      false,
    );
  });

  it("is not equal when the number of components differs", () => {
    expect(new Tags(["a"]).equals(new Tags(["a", "b"]))).toBe(false);
  });
});
