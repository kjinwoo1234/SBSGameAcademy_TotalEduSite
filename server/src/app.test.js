import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { app, resetLoginFails, loadTimetable, loadTopics, timetableSyncDone } from "./app.js";

const post = body => app.request("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const TEACHER = { name: "강사1", employeeNo: 1001, placeNo: "27", placeName: "게임대전", instructorYn: "Y", mentorYn: "N" };
const SCHEDULE_PATH = "/api/op/b08/b0801/classtime/daily/list";
const ATTENDANCE_PATH = "/api/cm07/attendance/info";
const STAFF = { ...TEACHER, instructorYn: "N", mentorYn: "N" };
const DAY = {
  class_time_no: 1, class_time_dtl_no: 501, subject_short_name: "게임그래픽&#40;3H&#41;", classroom_name: "A", start_date: "2026-12-15", end_date: "2027-01-08",
  class_day_type_name: "화목/화목금", start_time: "15:00", end_time: "18:00", teacher_name: "강사1", add_teacher_name: "", instructor_no: 1001, add_instructor_no: null, class_cancellation_yn: "N",
  student_counts: 12,
};
const DAYS = [
  { ...DAY, lecture_date: "2027-01-08" },
  { ...DAY, lecture_date: "2027-01-07" },
  { ...DAY, lecture_date: "2027-01-05", start_time: "16:00" },
  { ...DAY, lecture_date: "2027-01-06", class_cancellation_yn: "Y" },
];
const realFetch = globalThis.fetch;
let calls;
let scheduleReply;
let attendanceReply;
let timetableFile;
let topicsFile;
const BOOK = {
  dates: ["2026-12-15", "2026-12-17", "2026-12-18"],
  list: [
    { student_name: "학생&#40;1&#41;", "2026-12-15": "O", "2026-12-17": "/", "2026-12-18": null },
    { student_name: "학생2", "2026-12-15": "X", "2026-12-17": "#", "2026-12-18": "-" },
  ],
};
const intranetReplies = reply => {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/api/auth/logout")) return Response.json({ errorCode: { code: "OK" } });
    if (url.endsWith(SCHEDULE_PATH)) return scheduleReply();
    if (url.endsWith(ATTENDANCE_PATH)) return attendanceReply(JSON.parse(init.body));
    return reply(JSON.parse(init.body));
  };
};
const timetable = () => app.request("/api/timetable");
const sessionCookie = res => res.headers.get("set-cookie")?.split(";")[0];
const saveTopic = (body, cookie) => app.request("/api/topics", {
  method: "POST", headers: { "Content-Type": "application/json", ...(cookie ? { Cookie: cookie } : {}) }, body: JSON.stringify(body),
});
const topicsOf = async id => (await (await timetable()).json()).classes.find(k => k.id === id).topics;
const loginAndSync = async () => {
  const res = await post({ id: "stu1", pw: "right" });
  await timetableSyncDone();
  return res;
};

beforeEach(async () => {
  process.env.INTRANET_URL = "https://intranet.test";
  process.env.TIMETABLE_SITE_CODE = "02";
  process.env.TIMETABLE_PLACE = "27";
  calls = [];
  scheduleReply = () => Response.json({ errorCode: { code: "OK" }, data: { list: DAYS } });
  attendanceReply = () => Response.json({ errorCode: { code: "OK" }, data: { info: BOOK } });
  resetLoginFails();
  timetableFile = join(await mkdtemp(join(tmpdir(), "timetable-")), "data", "timetable.json");
  await loadTimetable(timetableFile);
  topicsFile = join(dirname(timetableFile), "topics.json");
  await loadTopics(topicsFile);
  intranetReplies(({ userPw }) => userPw === "right"
    ? Response.json({ errorCode: { code: "LOGIN_SUCCESS" }, data: { user: { accessToken: "tok", ...TEACHER } } })
    : Response.json({ errorCode: { code: "PASSWORD_MISMATCH", message: "비밀번호가 틀렸습니다." } }, { status: 400 }));
});
afterEach(() => { globalThis.fetch = realFetch; });

test("인트라넷 로그인이 성공하면 이름·역할·지점을 돌려주고 인트라넷에서 로그아웃한다", async () => {
  const res = await post({ id: " stu1 ", pw: "right" });
  await timetableSyncDone();
  assert.equal(res.status, 200);
  const { attendance, ...body } = await res.json();
  assert.deepEqual(body, { id: "stu1", name: "강사1", role: "teacher", teacherNo: "1001", place: { no: "27", name: "게임대전" } });
  assert.equal(attendance.length, 1);
  assert.equal(calls[0].url, "https://intranet.test/api/auth/login");
  assert.deepEqual(JSON.parse(calls[0].init.body), { userId: "stu1", userPw: "right" });
  assert.equal(calls[0].init.headers.Origin, "https://intranet.test");
  assert.match(calls[0].init.headers["User-Agent"], /^Mozilla\//);
  const logout = calls.at(-1);
  assert.equal(logout.url, "https://intranet.test/api/auth/logout");
  assert.equal(logout.init.headers.Authorization, "Bearer tok");
});

test("아무도 로그인하지 않았으면 시간표는 503", async () => {
  assert.equal((await timetable()).status, 503);
});

test("로그인한 계정의 토큰으로 날짜별 시간표를 받아 반마다 실제 수업 날짜를 묶어 돌려준다", async () => {
  await loginAndSync();
  const schedule = calls.find(c => c.url.endsWith(SCHEDULE_PATH));
  assert.equal(schedule.init.headers.Authorization, "Bearer tok");
  assert.equal(JSON.parse(schedule.init.body).place, "27");
  assert.ok(calls.indexOf(schedule) < calls.findIndex(c => c.url.endsWith("/api/auth/logout")));

  const res = await timetable();
  assert.equal(res.status, 200);
  const { fetchedAt, classes } = await res.json();
  assert.ok(Date.parse(fetchedAt));
  assert.deepEqual(classes, [{
    id: 1, subject: "게임그래픽(3H)", classroom: "A", teacher: "강사1", startDate: "2026-12-15", endDate: "2027-01-08", days: "화목/화목금", topics: {},
    sessions: [
      { date: "2027-01-05", startTime: "16:00", endTime: "18:00" },
      { date: "2027-01-07", startTime: "15:00", endTime: "18:00" },
      { date: "2027-01-08", startTime: "15:00", endTime: "18:00" },
    ],
  }]);
});

test("로그인 직후 시간표를 받는 중이면 끝날 때까지 기다렸다가 돌려준다", async () => {
  let release;
  const held = new Promise(resolve => { release = resolve; });
  const reply = scheduleReply;
  scheduleReply = async () => { await held; return reply(); };
  intranetReplies(() => Response.json({ errorCode: { code: "LOGIN_SUCCESS" }, data: { user: { accessToken: "tok", ...STAFF } } }));
  await post({ id: "staff", pw: "right" });
  const pending = timetable();
  release();
  const res = await pending;
  assert.equal(res.status, 200);
  assert.equal((await res.json()).classes.length, 1);
});

test("강사 번호를 붙이면 주강사나 보조강사인 반만 주고, 강사 번호는 응답에 넣지 않는다", async () => {
  const OTHER = { ...DAY, class_time_no: 2, lecture_date: "2027-01-07", teacher_name: "강사2", add_teacher_name: "강사1", instructor_no: 2002, add_instructor_no: 1001 };
  const THIRD = { ...DAY, class_time_no: 3, lecture_date: "2027-01-07", teacher_name: "강사3", instructor_no: 3003 };
  scheduleReply = () => Response.json({ errorCode: { code: "OK" }, data: { list: [...DAYS, OTHER, THIRD] } });
  await loginAndSync();
  const ids = async query => (await (await app.request("/api/timetable" + query)).json()).classes.map(k => k.id);
  assert.deepEqual(await ids("?teacher=1001"), [1, 2]);
  assert.deepEqual(await ids("?teacher=2002"), [2]);
  assert.deepEqual(await ids("?teacher="), []);
  assert.deepEqual(await ids(""), [1, 2, 3]);
  const { classes } = await (await timetable()).json();
  assert.ok(classes.every(k => !("teacherNos" in k)));
});

test("강사가 로그인하면 그 강사 토큰으로 담당 반 출석부만 받아 출결 기호를 글자로 바꿔 돌려준다", async () => {
  const THIRD = { ...DAY, class_time_no: 3, class_time_dtl_no: 503, lecture_date: "2027-01-07", instructor_no: 3003 };
  scheduleReply = () => Response.json({ errorCode: { code: "OK" }, data: { list: [...DAYS, THIRD] } });
  const res = await loginAndSync();
  const books = calls.filter(c => c.url.endsWith(ATTENDANCE_PATH));
  assert.equal(books.length, 1);
  assert.deepEqual(JSON.parse(books[0].init.body), { siteCode: "02", placeNo: 27, classTimeNo: 1, classTimeDtlNo: 501, fullPeriod: "Y", hideExamWait: true });
  assert.equal(books[0].init.headers.Authorization, "Bearer tok");
  assert.ok(calls.indexOf(books[0]) < calls.findIndex(c => c.url.endsWith("/api/auth/logout")));
  assert.deepEqual((await res.json()).attendance, [{
    id: 1,
    dates: ["2026-12-15", "2026-12-17", "2026-12-18"],
    students: [
      { name: "학생(1)", att: { "2026-12-15": "출석", "2026-12-17": "지각" } },
      { name: "학생2", att: { "2026-12-15": "결석", "2026-12-17": "조퇴" } },
    ],
  }]);
  const { classes } = await (await timetable()).json();
  assert.ok(classes.every(k => !("dtlNo" in k)));
});

test("출석부를 받지 못해도 로그인은 되고 출석부는 빈 목록이다", async () => {
  attendanceReply = () => Response.json({ errorCode: { code: "FORBIDDEN" } }, { status: 403 });
  const res = await loginAndSync();
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).attendance, []);
  assert.equal(calls.at(-1).url, "https://intranet.test/api/auth/logout");
});

test("강사가 아니면 출석부를 받지 않는다", async () => {
  intranetReplies(() => Response.json({ errorCode: { code: "LOGIN_SUCCESS" }, data: { user: { accessToken: "tok", ...STAFF } } }));
  const res = await loginAndSync();
  assert.equal((await res.json()).attendance, undefined);
  assert.equal(calls.filter(c => c.url.endsWith(ATTENDANCE_PATH)).length, 0);
});

test("받은 지 하루가 안 됐으면 다시 받지 않는다", async () => {
  await loginAndSync();
  calls = [];
  await loginAndSync();
  assert.equal(calls.filter(c => c.url.endsWith(SCHEDULE_PATH)).length, 0);
  assert.equal(calls.at(-1).url, "https://intranet.test/api/auth/logout");
});

test("받은 시간표를 파일에 남겨 서버를 다시 켜도 다시 받지 않고 비로그인 시간표를 준다", async () => {
  await loginAndSync();
  assert.equal(JSON.parse(await readFile(timetableFile, "utf8")).classes[0].id, 1);
  await loadTimetable(timetableFile);
  calls = [];
  const res = await timetable();
  assert.equal(res.status, 200);
  assert.deepEqual((await res.json()).classes.map(k => k.id), [1]);
  await loginAndSync();
  assert.equal(calls.filter(c => c.url.endsWith(SCHEDULE_PATH)).length, 0);
});

test("저장 파일이 깨졌으면 없는 것으로 보고 503", async () => {
  await loginAndSync();
  await writeFile(timetableFile, "not json");
  await loadTimetable(timetableFile);
  assert.equal((await timetable()).status, 503);
});

test("시간표 권한이 없는 계정이면 저장본을 바꾸지 않고 로그아웃한다", async () => {
  scheduleReply = () => Response.json({ errorCode: { code: "FORBIDDEN" } }, { status: 403 });
  const res = await loginAndSync();
  assert.equal(res.status, 200);
  assert.equal((await timetable()).status, 503);
  assert.equal(calls.at(-1).url, "https://intranet.test/api/auth/logout");
});

test("강사가 로그인하면 세션 쿠키를 주고, 그 쿠키로 담당 반 회차 주제를 저장하면 시간표의 반에 날짜별로 나온다", async () => {
  const res = await loginAndSync();
  assert.match(res.headers.get("set-cookie"), /HttpOnly/i);
  const save = await saveTopic({ lesson: 1, date: "2027-01-05", topic: " 오리엔테이션 " }, sessionCookie(res));
  assert.equal(save.status, 200);
  assert.deepEqual(await save.json(), { topic: "오리엔테이션" });
  assert.deepEqual(await topicsOf(1), { "2027-01-05": "오리엔테이션" });
});

test("쿠키가 없거나 모르는 쿠키면 401, 담당이 아닌 반이면 403이고 주제는 남지 않는다", async () => {
  const THIRD = { ...DAY, class_time_no: 3, lecture_date: "2027-01-07", instructor_no: 3003 };
  scheduleReply = () => Response.json({ errorCode: { code: "OK" }, data: { list: [...DAYS, THIRD] } });
  const cookie = sessionCookie(await loginAndSync());
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가" })).status, 401);
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가" }, "session=nope")).status, 401);
  assert.equal((await saveTopic({ lesson: 3, date: "2027-01-07", topic: "가" }, cookie)).status, 403);
  assert.equal((await saveTopic({ lesson: 99, date: "2027-01-07", topic: "가" }, cookie)).status, 403);
  assert.deepEqual(await topicsOf(1), {});
  assert.deepEqual(await topicsOf(3), {});
});

test("날짜가 YYYY-MM-DD가 아니거나 주제가 100자를 넘거나 글이 아니면 400", async () => {
  const cookie = sessionCookie(await loginAndSync());
  assert.equal((await saveTopic({ lesson: 1, date: "1/5", topic: "가" }, cookie)).status, 400);
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가".repeat(101) }, cookie)).status, 400);
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: 3 }, cookie)).status, 400);
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가".repeat(100) }, cookie)).status, 200);
});

test("빈 주제를 저장하면 그 회차 주제를 지운다", async () => {
  const cookie = sessionCookie(await loginAndSync());
  await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가" }, cookie);
  await saveTopic({ lesson: 1, date: "2027-01-07", topic: "나" }, cookie);
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: "  " }, cookie)).status, 200);
  assert.deepEqual(await topicsOf(1), { "2027-01-07": "나" });
});

test("저장한 주제는 파일에 남아 서버를 다시 켜도 나온다", async () => {
  const cookie = sessionCookie(await loginAndSync());
  await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가" }, cookie);
  assert.deepEqual(JSON.parse(await readFile(topicsFile, "utf8")), { 1: { "2027-01-05": "가" } });
  await loadTopics(topicsFile);
  assert.deepEqual(await topicsOf(1), { "2027-01-05": "가" });
});

test("로그아웃하거나 12시간이 지나면 그 쿠키로는 저장할 수 없다", async t => {
  const first = sessionCookie(await loginAndSync());
  const out = await app.request("/api/logout", { method: "POST", headers: { Cookie: first } });
  assert.equal(out.status, 200);
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가" }, first)).status, 401);

  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const second = sessionCookie(await loginAndSync());
  t.mock.timers.tick(12 * 60 * 60 * 1000);
  assert.equal((await saveTopic({ lesson: 1, date: "2027-01-05", topic: "가" }, second)).status, 401);
});

const me = cookie => app.request("/api/me", cookie ? { headers: { Cookie: cookie } } : undefined);

test("세션 쿠키로 /api/me 를 부르면 로그인 때 받은 사용자와 출석부를 다시 준다", async () => {
  const login = await loginAndSync();
  const res = await me(sessionCookie(login));
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), await login.json());
});

test("쿠키가 없거나 로그아웃했거나 12시간이 지났으면 /api/me 는 401", async t => {
  assert.equal((await me()).status, 401);
  const first = sessionCookie(await loginAndSync());
  await app.request("/api/logout", { method: "POST", headers: { Cookie: first } });
  assert.equal((await me(first)).status, 401);

  t.mock.timers.enable({ apis: ["Date"], now: Date.now() });
  const second = sessionCookie(await loginAndSync());
  t.mock.timers.tick(12 * 60 * 60 * 1000);
  assert.equal((await me(second)).status, 401);
});

test("강사가 아니면 세션 쿠키를 주지 않는다", async () => {
  intranetReplies(() => Response.json({ errorCode: { code: "LOGIN_SUCCESS" }, data: { user: { accessToken: "tok", ...STAFF } } }));
  const res = await loginAndSync();
  assert.equal(res.headers.get("set-cookie"), null);
});

test("인트라넷 로그인이 실패하면 인트라넷 메시지로 401", async () => {
  const res = await post({ id: "stu1", pw: "wrong" });
  assert.equal(res.status, 401);
  assert.deepEqual(await res.json(), { error: "비밀번호가 틀렸습니다." });
});

test("같은 아이디로 3번 실패하면 인트라넷에 보내지 않고 429", async () => {
  for (let i = 0; i < 3; i++) await post({ id: "stu1", pw: "wrong" });
  const before = calls.length;
  const res = await post({ id: "stu1", pw: "right" });
  assert.equal(res.status, 429);
  assert.equal(calls.length, before);
  assert.equal((await post({ id: "stu2", pw: "right" })).status, 200);
});

test("인트라넷에 연결할 수 없으면 502", async () => {
  globalThis.fetch = async () => { throw new TypeError("fetch failed"); };
  assert.equal((await post({ id: "stu1", pw: "right" })).status, 502);
});

test("빈 값이나 JSON이 아니면 인트라넷에 보내지 않고 400", async () => {
  assert.equal((await post({ id: "stu1", pw: "" })).status, 400);
  assert.equal((await post("not json")).status, 400);
  assert.equal((await post(null)).status, 400);
  assert.equal(calls.length, 0);
});

test("너무 큰 요청은 413", async () => {
  assert.equal((await post({ id: "a".repeat(20_000), pw: "pw" })).status, 413);
});

test("없는 경로는 404", async () => {
  assert.equal((await app.request("/api/nope")).status, 404);
});

test("강사·멘토가 아닌 직원은 지점 관리자, 멘토는 멘토", async () => {
  for (const [flags, role] of [[{ instructorYn: "N", mentorYn: "N" }, "branch"], [{ instructorYn: "N", mentorYn: "Y" }, "mentor"]]) {
    intranetReplies(() => Response.json({ errorCode: { code: "LOGIN_SUCCESS" }, data: { user: { ...TEACHER, ...flags } } }));
    const body = await (await post({ id: "staff", pw: "pw" })).json();
    assert.equal(body.role, role);
    assert.equal(body.teacherNo, undefined);
  }
});
