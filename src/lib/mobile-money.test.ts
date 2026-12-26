import { describe, expect, it } from "vitest";

import { normalizeUgandanMobile } from "./mobile-money.server";

describe("normalizeUgandanMobile", () => {
  it.each([
    ["0772 123 456", "256772123456"],
    ["+256772123456", "256772123456"],
    ["256772123456", "256772123456"],
    ["772123456", "256772123456"],
  ])("normalizes %s to the provider MSISDN", (input, expected) => {
    expect(normalizeUgandanMobile(input)).toBe(expected);
  });

  it.each(["", "0700", "+254772123456", "2561772123456"])(
    "rejects invalid Uganda number %s",
    (input) => {
      expect(() => normalizeUgandanMobile(input)).toThrow("Enter a valid Uganda mobile number.");
    },
  );
});
