import { expect, test } from "bun:test";

import { formatUgx, parseUgx } from "./format";

test("rent is shown in UGX with grouped thousands", () => {
  expect(formatUgx(850000)).toBe("UGX 850,000");
  expect(formatUgx(2800000)).toBe("UGX 2,800,000");
});

test("typed rent is read as whole shillings and never as another currency", () => {
  expect(parseUgx("1,200,000")).toBe(1200000);
  expect(parseUgx("UGX 850 000")).toBe(850000);
  expect(parseUgx("1.5m")).toBe(1500000);
  expect(parseUgx("$500")).toBeNull();
  expect(parseUgx("0")).toBeNull();
});
