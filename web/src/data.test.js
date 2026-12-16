import { describe, expect, test } from "vitest";
import { daysLabel, durationText, hourMin, isoDateLabel, parseHourMin, timerText } from "./data.js";

describe("parseHm", () => {
  test.each([
    ["19:10", 1150],
    ["19시10분", 1150],
    ["1910", 1150],
    ["19", 1140],
  ])("%s → %i분", (input, minutes) => expect(parseHourMin(input)).toBe(minutes));

  test.each(["24:00", "19:60", "abc", ""])("%s → NaN", input => expect(parseHourMin(input)).toBeNaN());
});

describe("daysLabel", () => {
  test("요일은 월요일부터, 겹치면 한 번만", () => {
    expect(daysLabel(["2026-12-20", "2026-12-16", "2026-12-14", "2026-12-21"], "19:00–22:00")).toBe("월·수·일 19:00–22:00");
  });
});

describe("시간 표시", () => {
  test("hourMin: 자정부터 분 → HH:MM", () => expect(hourMin(1150)).toBe("19:10"));
  test("timerText: 초 → MM:SS", () => expect(timerText(65)).toBe("01:05"));
  test("isoDateLabel: YYYY-MM-DD → MM/DD", () => expect(isoDateLabel("2026-01-05")).toBe("01/05"));
  test.each([[180, "3시간"], [90, "1시간 30분"], [45, "45분"]])("durationText(%i) → %s", (len, text) => expect(durationText(len)).toBe(text));
});
