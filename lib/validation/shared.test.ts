import { describe, expect, it } from "vitest";
import { z } from "zod";
import { blankToNull, blankToUndefined, trimmed, validate } from "./shared";

describe("blankToUndefined", () => {
  it.each([
    ["", undefined],
    ["   ", undefined],
    ["text", "text"],
    [" text ", " text "],
    [0, 0],
    [null, null],
    [undefined, undefined],
  ])("turns %j into %j", (input, expected) => {
    expect(blankToUndefined(input)).toBe(expected);
  });
});

describe("trimmed", () => {
  it.each([
    ["  text  ", "text"],
    ["", ""],
    [42, 42],
    [null, null],
  ])("turns %j into %j", (input, expected) => {
    expect(trimmed(input)).toBe(expected);
  });
});

describe("blankToNull", () => {
  it.each([
    ["", null],
    ["   ", null],
    [null, null],
    ["  text ", "text"],
    [undefined, undefined],
    [7, 7],
  ])("turns %j into %j", (input, expected) => {
    expect(blankToNull(input)).toBe(expected);
  });
});

describe("validate", () => {
  const schema = z
    .object({ name: z.string().min(1, "Name is required"), age: z.number("Age must be a number") })
    .refine((data) => data.name !== "admin", "That name is reserved");

  it("returns the parsed data on success", () => {
    expect(validate(schema, { name: "Jane", age: 30 })).toEqual({
      success: true,
      data: { name: "Jane", age: 30 },
    });
  });

  it("returns one error per field", () => {
    expect(validate(schema, { name: "", age: "old" })).toEqual({
      success: false,
      errors: { name: "Name is required", age: "Age must be a number" },
    });
  });

  it("keeps only the first error for a field", () => {
    const strict = z.object({ code: z.string().min(3, "Too short").regex(/^\d+$/, "Digits only") });
    expect(validate(strict, { code: "a" })).toEqual({
      success: false,
      errors: { code: "Too short" },
    });
  });

  it("puts errors that aren't tied to a field under `form`", () => {
    expect(validate(schema, { name: "admin", age: 30 })).toEqual({
      success: false,
      errors: { form: "That name is reserved" },
    });
  });
});
