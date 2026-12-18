import { describe, expect, test } from "vitest";
import { currentUser, daysLabel, durationText, emptyDb, hourMin, isoDateLabel, parseHourMin, signIn, signOut, timerText } from "./data.js";

describe("signIn", () => {
  test("서버가 준 계정으로 로그인하고, 다시 로그인해도 계정이 하나만 남는다", () => {
    const db = emptyDb();
    signIn(db, { id: "t1", name: "강사1", role: "teacher", place: { no: "27", name: "게임대전" } });
    signOut(db);
    signIn(db, { id: "t1", name: "강사1", role: "teacher" });
    expect(currentUser(db)).toEqual({ id: "t1", name: "강사1", role: "teacher" });
    expect(db.accounts).toHaveLength(1);
  });
});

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
