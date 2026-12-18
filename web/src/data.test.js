import { describe, expect, test } from "vitest";
import { currentUser, daysLabel, durationText, emptyDb, hourMin, importLessons, isoDateLabel, myClasses, parseHourMin, signIn, signOut, timerText } from "./data.js";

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

describe("importLessons", () => {
  const LESSON = { id: 7, subject: "유니티", teacher: "강사1, 강사2", days: "월수", sessions: [{ date: "2026-12-21", startTime: "09:00", endTime: "12:00" }, { date: "2026-12-23", startTime: "09:00", endTime: "12:00" }] };
  const teacherDb = no => { const db = emptyDb(); signIn(db, { id: "t" + no, name: "강사", role: "teacher", teacherNo: no }); return db; };

  test("시간표 반을 회차가 있는 수업으로 만들고, 그 강사의 담당 수업으로 본다", () => {
    const db = teacherDb("1001");
    importLessons(db, [LESSON], "1001");
    const [course] = myClasses(db);
    expect(course).toMatchObject({ name: "유니티", teacher: "강사1, 강사2", days: "월수", total: 2, lessonId: 7 });
    expect(course.sessions.map(s => s.date)).toEqual(["12/21", "12/23"]);
  });

  test("서버에 저장된 날짜별 주제를 회차 주제로 넣고, 회차마다 저장에 쓸 날짜를 남긴다", () => {
    const db = teacherDb("1001");
    importLessons(db, [{ ...LESSON, topics: { "2026-12-23": "변수와 타입" } }], "1001");
    const [course] = myClasses(db);
    expect(course.sessions.map(s => s.topic)).toEqual(["", "변수와 타입"]);
    expect(course.sessions.map(s => s.iso)).toEqual(["2026-12-21", "2026-12-23"]);
  });

  test("로그인 때 받은 출석부가 있으면 반 전체 수업일로 회차를 만들고 학생과 출결을 채운다", () => {
    const db = emptyDb();
    signIn(db, { id: "t1001", name: "강사", role: "teacher", teacherNo: "1001", attendance: [{
      id: 7, dates: ["2026-12-14", "2026-12-16", "2999-12-21"],
      students: [{ name: "학생1", att: { "2026-12-14": "출석", "2026-12-16": "조퇴" } }, { name: "학생2", att: { "2026-12-14": "결석" } }],
    }] });
    importLessons(db, [LESSON], "1001");
    const [course] = myClasses(db);
    expect(course.students).toEqual(["학생1", "학생2"]);
    expect(course.total).toBe(3);
    expect(course.sessions.map(s => s.status)).toEqual(["완료", "완료", "예정"]);
    expect(course.sessions.map(s => s.att)).toEqual([{ 학생1: "출석", 학생2: "결석" }, { 학생1: "조퇴" }, {}]);
  });

  test("로그아웃하면 받은 출석부를 지운다", () => {
    const db = emptyDb();
    signIn(db, { id: "t1", name: "강사", role: "teacher", attendance: [{ id: 7, dates: [], students: [] }] });
    signOut(db);
    expect(db.attendance).toEqual([]);
  });

  test("다시 가져와도 하나만 남고, 보조강사가 가져오면 두 강사 모두의 담당 수업이 된다", () => {
    const db = teacherDb("1001");
    importLessons(db, [LESSON], "1001");
    importLessons(db, [LESSON], "1001");
    importLessons(db, [LESSON], "2002");
    expect(db.classes).toHaveLength(1);
    expect(myClasses(db)).toHaveLength(1);
    signIn(db, { id: "t3003", name: "강사", role: "teacher", teacherNo: "3003" });
    expect(myClasses(db)).toHaveLength(0);
    signIn(db, { id: "t2002", name: "강사", role: "teacher", teacherNo: "2002" });
    expect(myClasses(db)).toHaveLength(1);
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
