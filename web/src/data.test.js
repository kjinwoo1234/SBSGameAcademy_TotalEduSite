import { describe, expect, test } from "vitest";
import { daysLabel, parseHm } from "./data.js";

describe("parseHm", () => {
  test.each([
    ["19:10", 1150],
    ["19시10분", 1150],
    ["1910", 1150],
    ["19", 1140],
  ])("%s → %i분", (input, minutes) => expect(parseHm(input)).toBe(minutes));

  test.each(["24:00", "19:60", "abc", ""])("%s → NaN", input => expect(parseHm(input)).toBeNaN());
});

describe("daysLabel", () => {
  test("요일은 월요일부터, 겹치면 한 번만", () => {
    // 2026-12-20은 일요일, 12-14·12-21은 월요일, 12-16은 수요일
    expect(daysLabel(["2026-12-20", "2026-12-16", "2026-12-14", "2026-12-21"], "19:00–22:00")).toBe("월·수·일 19:00–22:00");
  });
});
