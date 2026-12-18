import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

const MAX_LOGIN_BODY_BYTES = 10_000;  // 아이디·비밀번호만 오므로 이보다 크면 거절한다
const HTTP = { BAD_REQUEST: 400, UNAUTHORIZED: 401, NOT_FOUND: 404, TOO_LARGE: 413, TOO_MANY: 429, SERVER_ERROR: 500, BAD_GATEWAY: 502 };
const INTRANET_LOGIN_PATH = "/api/auth/login";
const INTRANET_LOGOUT_PATH = "/api/auth/logout";
const INTRANET_SUCCESS_CODES = ["LOGIN_SUCCESS", "OK"];
const INTRANET_TIMEOUT_MS = 10_000;
const MAX_FAILS_PER_ID = 3;  // 인트라넷 계정이 잠기기 전에 여기서 먼저 막는다
const FAIL_LOCK_MS = 10 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

const fails = new Map();  // 아이디 → { count, until }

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

// 인트라넷 로그인 API로 아이디·비밀번호를 확인하고 바로 로그아웃한다. 비밀번호는 저장하거나 로그에 남기지 않는다
async function intranetLogin(userId, userPw) {
  const res = await intranet(INTRANET_LOGIN_PATH, { userId, userPw });
  const body = await res.json().catch(() => ({}));
  if (!INTRANET_SUCCESS_CODES.includes(body?.errorCode?.code)) {
    console.log(new Date().toISOString(), "인트라넷 응답:", res.status, res.headers.get("content-type"), body?.errorCode?.code);
    return { ok: false, message: body?.errorCode?.message };
  }

  const { accessToken, ...user } = body?.data?.user ?? {};
  if (accessToken) await intranet(INTRANET_LOGOUT_PATH, {}, { Authorization: `Bearer ${accessToken}` }).catch(() => {});
  return { ok: true, user };
}

// 인트라넷은 직원용이라 강사·멘토 표시가 없는 직원은 지점 관리자로 본다
const siteRole = user => user.instructorYn === "Y" ? "teacher" : user.mentorYn === "Y" ? "mentor" : "branch";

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
  return c.json({ id: user, name, role: siteRole(result.user), place: { no: placeNo, name: placeName } });
});

app.notFound(c => c.json({ error: "없는 주소입니다." }, HTTP.NOT_FOUND));
app.onError((e, c) => {
  console.error(e);
  return c.json({ error: "서버 오류입니다." }, HTTP.SERVER_ERROR);
});
