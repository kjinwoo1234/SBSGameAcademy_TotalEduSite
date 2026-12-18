import { describe, expect, test } from "vitest";
import { inLesson, lessonCourse, nextSession, notStarted, runsOn, sessionState } from "./timetable.js";

const LESSON = {
  subject: "게임그래픽(3H)", classroom: "A", teacher: "강사1", startDate: "2026-12-15", endDate: "2027-01-08", days: "화목/화목금",
  sessions: [
    { date: "2026-12-17", startTime: "15:00", endTime: "18:00" },
    { date: "2026-12-22", startTime: "15:00", endTime: "18:00" },
    { date: "2027-01-08", startTime: "16:00", endTime: "18:00" },
  ],
};

describe("runsOn", () => {
  test.each([
    ["수업이 잡힌 목요일", new Date(2026, 11, 17), true],
    ["요일 규칙상 금요일이지만 수업이 없는 날", new Date(2026, 11, 18), false],
    ["수업이 잡힌 금요일", new Date(2027, 0, 8), true],
  ])("%s", (_, d, expected) => expect(runsOn(LESSON, d)).toBe(expected));
});

test("첫날 전이면 개강 전, 첫날부터는 아니다", () => {
  expect(notStarted(LESSON, new Date(2026, 11, 14))).toBe(true);
  expect(notStarted(LESSON, new Date(2026, 11, 15))).toBe(false);
});

describe("inLesson", () => {
  test.each([
    ["시작 시각", new Date(2026, 11, 17, 15, 0), true],
    ["끝나는 시각", new Date(2026, 11, 17, 18, 0), false],
    ["그날만 늦게 시작하는 수업의 원래 시작 시각", new Date(2027, 0, 8, 15, 0), false],
    ["수업 없는 날 같은 시각", new Date(2026, 11, 18, 16, 0), false],
  ])("%s", (_, d, expected) => expect(inLesson(LESSON, d)).toBe(expected));
});

describe("nextSession", () => {
  test.each([
    ["수업 중이면 오늘 수업", new Date(2026, 11, 17, 16, 0), "2026-12-17"],
    ["오늘 수업이 끝났으면 다음 수업", new Date(2026, 11, 17, 18, 0), "2026-12-22"],
    ["마지막 수업이 끝났으면 없음", new Date(2027, 0, 8, 19, 0), undefined],
  ])("%s", (_, d, expected) => expect(nextSession(LESSON, d)?.date).toBe(expected));
});

describe("sessionState", () => {
  const [first] = LESSON.sessions;
  test.each([
    ["전날이면 예정", new Date(2026, 11, 16, 16, 0), "upcoming"],
    ["당일 시작 전이면 예정", new Date(2026, 11, 17, 14, 59), "upcoming"],
    ["시작 시각부터 수업 중", new Date(2026, 11, 17, 15, 0), "live"],
    ["끝나는 시각부터 끝남", new Date(2026, 11, 17, 18, 0), "done"],
    ["다음날이면 끝남", new Date(2026, 11, 18, 9, 0), "done"],
  ])("%s", (_, d, expected) => expect(sessionState(first, d)).toBe(expected));
});

describe("lessonCourse", () => {
  test("시간표 수업을 반 페이지가 쓰는 회차 목록으로 바꾼다", () => {
    const course = lessonCourse(LESSON, new Date(2026, 11, 17, 16, 0));
    expect(course.name).toBe("게임그래픽(3H)");
    expect(course.teacher).toBe("강사1");
    expect(course.total).toBe(3);
    expect(course.students).toBeUndefined();
    expect(course.sessions.map(s => [s.no, s.date, s.status])).toEqual([[1, "12/17", "수업 중"], [2, "12/22", "예정"], [3, "01/08", "예정"]]);
  });
  test("서버에 저장된 날짜별 주제를 회차 주제로 넣는다", () => {
    const course = lessonCourse({ ...LESSON, topics: { "2026-12-22": "충돌 처리" } }, new Date(2026, 11, 17, 16, 0));
    expect(course.sessions.map(s => s.topic)).toEqual(["", "충돌 처리", ""]);
  });
  test("끝난 회차는 완료로 센다", () => {
    const course = lessonCourse(LESSON, new Date(2026, 11, 22, 19, 0));
    expect(course.sessions.map(s => s.status)).toEqual(["완료", "완료", "예정"]);
  });
});
