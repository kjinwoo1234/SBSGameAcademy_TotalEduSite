import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { deleteCookie, getCookie, setCookie } from "hono/cookie";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname } from "node:path";

const MAX_LOGIN_BODY_BYTES = 10_000;  // 아이디·비밀번호만 오므로 이보다 크면 거절한다
const MAX_TOPIC_BODY_BYTES = 10_000;
const MAX_TOPIC_LENGTH = 100;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const SESSION_COOKIE = "session";
const SESSION_MAX_AGE_S = 12 * 60 * 60;
const MS_PER_SECOND = 1000;
const HTTP = { BAD_REQUEST: 400, UNAUTHORIZED: 401, FORBIDDEN: 403, NOT_FOUND: 404, TOO_LARGE: 413, TOO_MANY: 429, SERVER_ERROR: 500, BAD_GATEWAY: 502, UNAVAILABLE: 503 };
const INTRANET_LOGIN_PATH = "/api/auth/login";
const INTRANET_LOGOUT_PATH = "/api/auth/logout";
const INTRANET_DAILY_PATH = "/api/op/b08/b0801/classtime/daily/list";  // 반마다 실제로 수업하는 날짜를 하루 한 줄씩 준다. 월수금/월수 반의 금요일이 격주 규칙과 다를 수 있어 요일 대신 이것을 쓴다
const INTRANET_ATTENDANCE_PATH = "/api/cm07/attendance/info";  // 인트라넷 출석부 창. 반의 아무 수업일 번호(class_time_dtl_no)와 fullPeriod "Y"(창의 「수강 전체 기간」)를 주면 반 전체 수업일과 학생별 출결을 준다. 빼면 그 수업일 하루만 준다
const ATTENDANCE_CODES = { O: "출석", "/": "지각", "#": "조퇴", X: "결석" };  // 인트라넷 출석부의 기호. 빈 칸과 "-"는 아직 체크하지 않은 날이다
const TIMETABLE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const TIMETABLE_DAYS = 30;
const MS_PER_DAY = 24 * 60 * 60 * 1000;
const ACADEMY_TIME_ZONE = "Asia/Seoul";
const INTRANET_SUCCESS_CODES = ["LOGIN_SUCCESS", "OK"];
const INTRANET_TIMEOUT_MS = 10_000;
const MAX_FAILS_PER_ID = 3;  // 인트라넷 계정이 잠기기 전에 여기서 먼저 막는다
const FAIL_LOCK_MS = 10 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

const fails = new Map();  // 아이디 → { count, until }
const sessions = new Map();  // 세션 쿠키 값 → { teacherNo, user, until }. user는 로그인 응답 그대로라 새로고침한 화면이 /api/me 로 되살린다. 서버를 다시 켜면 비우므로 강사는 다시 로그인한다

export const resetLoginFails = () => fails.clear();

// 인트라넷 앞단이 Node 기본 User-Agent를 403으로 막으므로 브라우저에서 로그인할 때의 헤더를 붙인다
const BROWSER_UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36";
const intranet = (path, body, headers = {}) => fetch(process.env.INTRANET_URL + path, {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json, text/plain, */*",
    Origin: process.env.INTRANET_URL,
    Referer: process.env.INTRANET_URL + "/login",
    "User-Agent": BROWSER_UA,
    ...headers,
  },
  body: JSON.stringify(body),
  signal: AbortSignal.timeout(INTRANET_TIMEOUT_MS),
});

// 비로그인 화면에 보여 줄 시간표. 누군가 로그인할 때 하루가 지났으면 그 계정의 토큰으로 다시 받는다
// 받을 때마다 JSON 파일에 남기고 서버를 켤 때 읽으므로, 다시 켜도 로그인을 기다리지 않는다. 파일이 없거나 깨졌으면 비어 있는 것으로 본다
let timetable = null;  // { fetchedAt, classes }
let timetableSync = null;
let timetableFile = null;

export async function loadTimetable(file) {
  timetableFile = file;
  timetableSync = null;
  timetable = await readFile(file, "utf8").then(JSON.parse).catch(() => null);
}
export const timetableSyncDone = () => timetableSync;

// 반 번호 → { 수업 날짜(YYYY-MM-DD) → 주제 }. 강사가 커리큘럼에 적은 회차 주제를 JSON 파일에 남긴다
let topics = {};
let topicsFile = null;
let topicsWrite = Promise.resolve();

export async function loadTopics(file) {
  topicsFile = file;
  topics = await readFile(file, "utf8").then(JSON.parse).catch(() => ({}));
}

// 저장이 겹쳐도 파일이 섞이지 않도록 하나씩 쓴다
function saveTopics() {
  const text = JSON.stringify(topics);
  topicsWrite = topicsWrite.catch(() => {}).then(async () => {
    await mkdir(dirname(topicsFile), { recursive: true });
    await writeFile(topicsFile, text);
  });
  return topicsWrite;
}

const academyDate = ms => new Date(ms).toLocaleDateString("sv-SE", { timeZone: ACADEMY_TIME_ZONE });
const decodeEntities = s => String(s ?? "").replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)));

async function fetchTimetable(auth) {
  const now = Date.now();
  const res = await intranet(INTRANET_DAILY_PATH, {
    siteCode: process.env.TIMETABLE_SITE_CODE,
    place: process.env.TIMETABLE_PLACE,
    placeNo: process.env.TIMETABLE_PLACE,
    stDate: academyDate(now),
    edDate: academyDate(now + TIMETABLE_DAYS * MS_PER_DAY),
  }, auth);
  const body = await res.json().catch(() => ({}));
  const list = body?.data?.list;
  if (!INTRANET_SUCCESS_CODES.includes(body?.errorCode?.code) || !Array.isArray(list)) {
    console.log(new Date().toISOString(), "시간표를 받지 못했습니다:", res.status, body?.errorCode?.code);
    return;
  }
  // 수강 인원 같은 내부 정보는 비로그인 화면에 내보내지 않는다. 강사 번호는 담당 수업을 고르는 데만 쓰고 응답에서 뺀다
  const byClass = new Map();
  for (const row of list.filter(r => r.class_cancellation_yn !== "Y").sort((a, b) => a.lecture_date.localeCompare(b.lecture_date))) {
    if (!byClass.has(row.class_time_no)) byClass.set(row.class_time_no, {
      id: row.class_time_no,
      subject: decodeEntities(row.subject_short_name),
      classroom: decodeEntities(row.classroom_name),
      teacher: [row.teacher_name, row.add_teacher_name].filter(Boolean).join(", "),
      teacherNos: [row.instructor_no, row.add_instructor_no].filter(Boolean).map(String),
      dtlNo: row.class_time_dtl_no,
      startDate: row.start_date,
      endDate: row.end_date,
      days: row.class_day_type_name,
      sessions: [],
    });
    byClass.get(row.class_time_no).sessions.push({ date: row.lecture_date, startTime: row.start_time, endTime: row.end_time });
  }
  timetable = { fetchedAt: new Date(now).toISOString(), classes: [...byClass.values()] };
  if (!timetableFile) return;
  try {
    await mkdir(dirname(timetableFile), { recursive: true });
    await writeFile(timetableFile, JSON.stringify(timetable));
  } catch (e) {
    console.error(new Date().toISOString(), "시간표 파일 저장 실패:", e.code);
  }
}

async function fetchClassAttendance(auth, lesson) {
  const res = await intranet(INTRANET_ATTENDANCE_PATH, {
    siteCode: process.env.TIMETABLE_SITE_CODE,
    placeNo: Number(process.env.TIMETABLE_PLACE),
    classTimeNo: lesson.id,
    classTimeDtlNo: lesson.dtlNo,
    fullPeriod: "Y",
    hideExamWait: true,
  }, auth);
  const body = await res.json().catch(() => ({}));
  const info = body?.data?.info;
  if (!INTRANET_SUCCESS_CODES.includes(body?.errorCode?.code) || !Array.isArray(info?.dates) || !Array.isArray(info?.list)) {
    console.log(new Date().toISOString(), "출석부를 받지 못했습니다:", lesson.id, res.status, body?.errorCode?.code);
    return null;
  }
  return {
    id: lesson.id,
    dates: info.dates,
    students: info.list.map(row => ({
      name: decodeEntities(row.student_name),
      att: Object.fromEntries(info.dates.filter(date => ATTENDANCE_CODES[row[date]]).map(date => [date, ATTENDANCE_CODES[row[date]]])),
    })),
  };
}

// 학생 이름과 출결이 들어 있으므로 서버에 두지 않고, 로그인한 강사의 토큰으로 그 강사가 맡은 반만 받아 그 강사에게만 돌려준다
async function fetchAttendance(auth, teacher) {
  const mine = timetable?.classes.filter(k => k.teacherNos.includes(teacher)) ?? [];
  const books = await Promise.all(mine.map(k => fetchClassAttendance(auth, k).catch(e => {
    console.error(new Date().toISOString(), "출석부 받기 실패:", k.id, e.name);
    return null;
  })));
  return books.filter(Boolean);
}

// 시간표가 하루 지났으면 다시 받고, 강사면 출석부도 받은 뒤 인트라넷에서 로그아웃한다
async function syncThenLogout(auth, teacher) {
  try {
    await timetableSync;
    if (!timetable || Date.now() - Date.parse(timetable.fetchedAt) >= TIMETABLE_MAX_AGE_MS) await fetchTimetable(auth);
    return teacher ? await fetchAttendance(auth, teacher) : undefined;
  } catch (e) {
    console.error(new Date().toISOString(), "시간표 받기 실패:", e.name);
    return teacher ? [] : undefined;
  } finally {
    await intranet(INTRANET_LOGOUT_PATH, {}, auth).catch(() => {});
  }
}

// 인트라넷 로그인 API로 아이디·비밀번호를 확인한다. 비밀번호는 저장하거나 로그에 남기지 않는다
// 강사가 아니면 토큰은 로그인 응답을 늦추지 않도록 뒤에서 시간표를 받는 데 쓰고 바로 로그아웃한다. 받는 중이면 기다리지 않고 로그아웃한다
// 강사면 담당 반 출석부를 응답에 넣어야 하므로 시간표와 출석부를 다 받은 뒤에 응답한다
async function intranetLogin(userId, userPw) {
  const res = await intranet(INTRANET_LOGIN_PATH, { userId, userPw });
  const body = await res.json().catch(() => ({}));
  if (!INTRANET_SUCCESS_CODES.includes(body?.errorCode?.code)) {
    console.log(new Date().toISOString(), "인트라넷 응답:", res.status, res.headers.get("content-type"), body?.errorCode?.code);
    return { ok: false, message: body?.errorCode?.message };
  }

  const { accessToken, ...user } = body?.data?.user ?? {};
  const teacher = teacherNo(user);
  if (!accessToken) return { ok: true, user, attendance: teacher ? [] : undefined };
  const auth = { Authorization: `Bearer ${accessToken}` };
  if (teacher) return { ok: true, user, attendance: await syncThenLogout(auth, teacher) };
  if (timetableSync) intranet(INTRANET_LOGOUT_PATH, {}, auth).catch(() => {});
  else timetableSync = syncThenLogout(auth).finally(() => { timetableSync = null; });
  return { ok: true, user };
}

// 인트라넷은 직원용이라 강사·멘토 표시가 없는 직원은 지점 관리자로 본다
const siteRole = user => user.instructorYn === "Y" ? "teacher" : user.mentorYn === "Y" ? "mentor" : "branch";
// 인트라넷 화면도 강사 계정의 사번(employeeNo)을 시간표의 강사 번호(instructor_no)로 쓴다
const teacherNo = user => user.instructorYn === "Y" && user.employeeNo != null ? String(user.employeeNo) : undefined;
const publicClass = ({ teacherNos, dtlNo, ...rest }) => ({ ...rest, topics: topics[rest.id] ?? {} });

export const app = new Hono().basePath("/api");

const tooLarge = c => c.json({ error: "요청이 너무 큽니다." }, HTTP.TOO_LARGE);

app.post("/login", bodyLimit({ maxSize: MAX_LOGIN_BODY_BYTES, onError: tooLarge }), async c => {
  const { id, pw } = (await c.req.json().catch(() => null)) ?? {};
  const user = typeof id === "string" ? id.trim() : "";
  if (!user || typeof pw !== "string" || !pw) return c.json({ error: "아이디와 비밀번호를 입력하세요." }, HTTP.BAD_REQUEST);

  const now = Date.now();
  const saved = fails.get(user);
  const fail = saved?.until && saved.until <= now ? undefined : saved;
  if (fail?.until) {
    const minutes = Math.ceil((fail.until - now) / MS_PER_MINUTE);
    return c.json({ error: `로그인을 여러 번 실패해 잠시 막았습니다. ${minutes}분 뒤에 다시 시도하세요.` }, HTTP.TOO_MANY);
  }

  let result;
  try {
    result = await intranetLogin(user, pw);
  } catch (e) {
    console.error(new Date().toISOString(), "인트라넷 연결 실패:", e.name);
    return c.json({ error: "인트라넷에 연결할 수 없어 로그인할 수 없습니다." }, HTTP.BAD_GATEWAY);
  }

  if (!result.ok) {
    const count = (fail?.count ?? 0) + 1;
    fails.set(user, { count, until: count >= MAX_FAILS_PER_ID ? now + FAIL_LOCK_MS : 0 });
    console.log(new Date().toISOString(), "로그인 실패:", user);
    return c.json({ error: result.message || "인트라넷 아이디 또는 비밀번호가 맞지 않습니다." }, HTTP.UNAUTHORIZED);
  }

  fails.delete(user);
  console.log(new Date().toISOString(), "로그인 성공:", user);
  const { name, placeNo, placeName } = result.user;
  const teacher = teacherNo(result.user);
  const body = { id: user, name, role: siteRole(result.user), teacherNo: teacher, place: { no: placeNo, name: placeName }, attendance: result.attendance };
  if (teacher) {
    const token = crypto.randomUUID();
    sessions.set(token, { teacherNo: teacher, user: body, until: Date.now() + SESSION_MAX_AGE_S * MS_PER_SECOND });
    setCookie(c, SESSION_COOKIE, token, { path: "/api", httpOnly: true, sameSite: "Strict", maxAge: SESSION_MAX_AGE_S });
  }
  return c.json(body);
});

// 로그인 직후 화면이 바로 시간표를 찾으므로 그 로그인으로 받는 중이면 끝날 때까지 기다린다
// ?teacher=강사 번호 를 붙이면 그 강사가 주강사나 보조강사인 반만 준다
app.get("/timetable", async c => {
  await timetableSync;
  if (!timetable) return c.json({ error: "시간표를 아직 가져오지 못했습니다." }, HTTP.UNAVAILABLE);
  const teacher = c.req.query("teacher");
  const classes = teacher === undefined ? timetable.classes : timetable.classes.filter(k => k.teacherNos.includes(teacher));
  return c.json({ fetchedAt: timetable.fetchedAt, classes: classes.map(publicClass) });
});

app.post("/logout", c => {
  sessions.delete(getCookie(c, SESSION_COOKIE));
  deleteCookie(c, SESSION_COOKIE, { path: "/api" });
  return c.json({});
});

const sessionOf = c => {
  const token = getCookie(c, SESSION_COOKIE);
  const session = sessions.get(token);
  if (session && session.until > Date.now()) return session;
  sessions.delete(token);
  return undefined;
};
const sessionTeacher = c => sessionOf(c)?.teacherNo;

app.get("/me", c => {
  const session = sessionOf(c);
  return session ? c.json(session.user) : c.json({ error: "로그인하지 않았습니다." }, HTTP.UNAUTHORIZED);
});

// 담당 강사만 자기 반의 회차 주제를 고친다. 빈 주제는 지운다
app.post("/topics", bodyLimit({ maxSize: MAX_TOPIC_BODY_BYTES, onError: tooLarge }), async c => {
  const teacher = sessionTeacher(c);
  if (!teacher) return c.json({ error: "다시 로그인하세요." }, HTTP.UNAUTHORIZED);
  const { lesson, date, topic } = (await c.req.json().catch(() => null)) ?? {};
  const text = typeof topic === "string" ? topic.trim() : null;
  if (typeof date !== "string" || !ISO_DATE.test(date) || text === null || text.length > MAX_TOPIC_LENGTH) {
    return c.json({ error: `주제는 ${MAX_TOPIC_LENGTH}자까지 적을 수 있습니다.` }, HTTP.BAD_REQUEST);
  }
  if (!timetable?.classes.some(k => k.id === lesson && k.teacherNos.includes(teacher))) return c.json({ error: "담당하는 수업만 고칠 수 있습니다." }, HTTP.FORBIDDEN);

  const before = topics;
  const byDate = { ...topics[lesson] };
  if (text) byDate[date] = text;
  else delete byDate[date];
  topics = { ...topics, [lesson]: byDate };
  try {
    await saveTopics();
  } catch (e) {
    console.error(new Date().toISOString(), "주제 파일 저장 실패:", e.code);
    topics = before;
    return c.json({ error: "주제를 저장하지 못했습니다." }, HTTP.SERVER_ERROR);
  }
  return c.json({ topic: text });
});

app.notFound(c => c.json({ error: "없는 주소입니다." }, HTTP.NOT_FOUND));
app.onError((e, c) => {
  console.error(e);
  return c.json({ error: "서버 오류입니다." }, HTTP.SERVER_ERROR);
});
