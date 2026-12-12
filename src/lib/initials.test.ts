import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it.each([
    ["Asha Khan", "AK"],
    ["asha khan", "AK"],
    ["  Asha   Khan  ", "AK"],
    ["Madonna", "M"],
    ["Dr. Asha Rao", "DA"],
    ["Ana María de la Cruz", "AM"],
    ["आशा खान", "आख"],
    ["😀 Smile", "😀S"],
    ["", "?"],
    ["   ", "?"],
  ])("turns %j into %j", (name, expected) => {
    expect(initials(name)).toBe(expected);
  });
});
