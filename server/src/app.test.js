import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { app, resetLoginFails, resetTimetable, timetableSyncDone } from "./app.js";

const post = body => app.request("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const TEACHER = { name: "강사1", employeeNo: 1001, placeNo: "27", placeName: "게임대전", instructorYn: "Y", mentorYn: "N" };
const SCHEDULE_PATH = "/api/op/b08/b0801/classtime/daily/list";
const DAY = {
  class_time_no: 1, subject_short_name: "게임그래픽&#40;3H&#41;", classroom_name: "A", start_date: "2026-12-15", end_date: "2027-01-08",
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
const intranetReplies = reply => {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/api/auth/logout")) return Response.json({ errorCode: { code: "OK" } });
    if (url.endsWith(SCHEDULE_PATH)) return scheduleReply();
    return reply(JSON.parse(init.body));
  };
};
const timetable = () => app.request("/api/timetable");
const loginAndSync = async () => {
  const res = await post({ id: "stu1", pw: "right" });
  await timetableSyncDone();
  return res;
};

beforeEach(() => {
  process.env.INTRANET_URL = "https://intranet.test";
  process.env.TIMETABLE_SITE_CODE = "02";
  process.env.TIMETABLE_PLACE = "27";
  calls = [];
  scheduleReply = () => Response.json({ errorCode: { code: "OK" }, data: { list: DAYS } });
  resetLoginFails();
  resetTimetable();
  intranetReplies(({ userPw }) => userPw === "right"
    ? Response.json({ errorCode: { code: "LOGIN_SUCCESS" }, data: { user: { accessToken: "tok", ...TEACHER } } })
    : Response.json({ errorCode: { code: "PASSWORD_MISMATCH", message: "비밀번호가 틀렸습니다." } }, { status: 400 }));
});
afterEach(() => { globalThis.fetch = realFetch; });

test("인트라넷 로그인이 성공하면 이름·역할·지점을 돌려주고 인트라넷에서 로그아웃한다", async () => {
  const res = await post({ id: " stu1 ", pw: "right" });
  await timetableSyncDone();
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id: "stu1", name: "강사1", role: "teacher", teacherNo: "1001", place: { no: "27", name: "게임대전" } });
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
    id: 1, subject: "게임그래픽(3H)", classroom: "A", teacher: "강사1", startDate: "2026-12-15", endDate: "2027-01-08", days: "화목/화목금",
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
  await post({ id: "stu1", pw: "right" });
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

test("받은 지 하루가 안 됐으면 다시 받지 않는다", async () => {
  await loginAndSync();
  calls = [];
  await loginAndSync();
  assert.equal(calls.filter(c => c.url.endsWith(SCHEDULE_PATH)).length, 0);
  assert.equal(calls.at(-1).url, "https://intranet.test/api/auth/logout");
});

test("시간표 권한이 없는 계정이면 저장본을 바꾸지 않고 로그아웃한다", async () => {
  scheduleReply = () => Response.json({ errorCode: { code: "FORBIDDEN" } }, { status: 403 });
  const res = await loginAndSync();
  assert.equal(res.status, 200);
  assert.equal((await timetable()).status, 503);
  assert.equal(calls.at(-1).url, "https://intranet.test/api/auth/logout");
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
