import { expect, it } from "vitest";

import { parseNames } from "@/staff/parseNames";

it("reads pasted names", () => {
  expect(parseNames(" Riya \n\nAarav, Diya\nRiya\r\nSara   M")).toEqual(["Riya", "Aarav", "Diya", "Sara M"]);
  expect(parseNames(" , \n")).toEqual([]);
  expect(parseNames("x".repeat(60))[0]).toHaveLength(40);
});
