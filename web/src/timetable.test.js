import { describe, expect, test } from "vitest";
import { inLesson, notStarted, runsOn } from "./timetable.js";

const LESSON = { subject: "게임UI4", classroom: "C", startDate: "2026-11-26", endDate: "2026-12-24", days: "화목", startTime: "18:00", endTime: "20:00" };

describe("runsOn", () => {
  test.each([
    ["기간 안의 목요일", new Date(2026, 11, 17), true],
    ["기간 안의 금요일", new Date(2026, 11, 18), false],
    ["기간이 끝난 뒤의 화요일", new Date(2026, 11, 29), false],
    ["첫날", new Date(2026, 10, 26), true],
  ])("%s", (_, d, expected) => expect(runsOn(LESSON, d)).toBe(expected));
});

test("첫날 전이면 개강 전, 첫날부터는 아니다", () => {
  expect(notStarted(LESSON, new Date(2026, 10, 25))).toBe(true);
  expect(notStarted(LESSON, new Date(2026, 10, 26))).toBe(false);
});

describe("inLesson", () => {
  test.each([
    ["시작 시각", new Date(2026, 11, 17, 18, 0), true],
    ["끝나는 시각", new Date(2026, 11, 17, 20, 0), false],
    ["시작 전", new Date(2026, 11, 17, 17, 59), false],
    ["수업 없는 날 같은 시각", new Date(2026, 11, 18, 19, 0), false],
  ])("%s", (_, d, expected) => expect(inLesson(LESSON, d)).toBe(expected));
});
