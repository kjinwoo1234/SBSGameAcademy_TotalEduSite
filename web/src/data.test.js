import { describe, expect, test } from "vitest";
import { careStatus, currentUser, daysLabel, durationText, emptyDb, hourMin, importLessons, isoDateLabel, myClasses, parseHourMin, signIn, signOut, timerText } from "./data.js";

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

describe("careStatus", () => {
  const NOW = new Date(2026, 11, 18);
  const RECENT_LOG = new Date(2026, 11, 15);
  const course = (marks, assignments = []) => ({
    sessions: [...marks.map((m, i) => ({ no: i + 1, date: `12/${i + 1}`, status: "완료", att: m ? { 학생: m } : {} })), { no: marks.length + 1, date: "12/31", status: "예정", att: {} }],
    assignments,
  });
  const status = (c, lastLog = RECENT_LOG) => careStatus({ course: c, name: "학생", lastLog, now: NOW });

  test("결석도 미제출도 없고 최근 관리 기록이 있으면 정상", () => {
    expect(status(course(["출석", "지각", "출석"]))).toEqual({ level: "정상", reasons: [] });
  });

  test("연속 결석 2회면 관리 필요", () => {
    expect(status(course(["출석", "출석", "출석", "출석", "출석", "결석", "결석"]))).toEqual({ level: "관리 필요", reasons: ["연속 결석 2회"] });
  });

  test("기록이 3회차 이상이고 출석률이 70% 미만이면 관리 필요", () => {
    expect(status(course(["결석", "출석", "결석", "출석"]))).toEqual({ level: "관리 필요", reasons: ["출석률 50%"] });
  });

  test("기록이 2회차뿐이면 출석률로는 관리 필요가 아니다", () => {
    expect(status(course(["결석", "출석"])).level).toBe("주의");
  });

  test("지난 마감 과제를 2건 안 내면 관리 필요", () => {
    const asg = [{ due: "12/1", submitted: [] }, { due: "12/2", submitted: [] }];
    expect(status(course(["출석", "출석", "출석"], asg))).toEqual({ level: "관리 필요", reasons: ["과제 미제출 2건"] });
  });

  test("결석이나 미제출이 1건이면 주의", () => {
    const asg = [{ due: "12/1", submitted: [] }];
    expect(status(course(["결석", "출석", "출석", "출석"], asg))).toEqual({ level: "주의", reasons: ["결석 1회", "과제 미제출 1건"] });
  });

  test("관리 기록이 14일 이상 없으면 주의, 한 번도 없으면 기록 없음", () => {
    expect(status(course(["출석"]), new Date(2026, 11, 4))).toEqual({ level: "주의", reasons: ["관리 기록 14일 없음"] });
    expect(status(course(["출석"]), new Date(2026, 11, 5)).level).toBe("정상");
    expect(status(course(["출석"]), null)).toEqual({ level: "주의", reasons: ["관리 기록 없음"] });
  });
});
