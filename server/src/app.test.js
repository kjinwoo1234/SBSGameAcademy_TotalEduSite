import { test, beforeEach, afterEach } from "node:test";
import assert from "node:assert/strict";
import { app, resetLoginFails } from "./app.js";

const post = body => app.request("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

const TEACHER = { name: "강사1", placeNo: "27", placeName: "게임대전", instructorYn: "Y", mentorYn: "N" };
const realFetch = globalThis.fetch;
let calls;
const intranetReplies = reply => {
  globalThis.fetch = async (url, init) => {
    calls.push({ url, init });
    if (url.endsWith("/api/auth/logout")) return Response.json({ errorCode: { code: "OK" } });
    return reply(JSON.parse(init.body));
  };
};

beforeEach(() => {
  process.env.INTRANET_URL = "https://intranet.test";
  calls = [];
  resetLoginFails();
  intranetReplies(({ userPw }) => userPw === "right"
    ? Response.json({ errorCode: { code: "LOGIN_SUCCESS" }, data: { user: { accessToken: "tok", ...TEACHER } } })
    : Response.json({ errorCode: { code: "PASSWORD_MISMATCH", message: "비밀번호가 틀렸습니다." } }, { status: 400 }));
});
afterEach(() => { globalThis.fetch = realFetch; });

test("인트라넷 로그인이 성공하면 이름·역할·지점을 돌려주고 인트라넷에서 로그아웃한다", async () => {
  const res = await post({ id: " stu1 ", pw: "right" });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id: "stu1", name: "강사1", role: "teacher", place: { no: "27", name: "게임대전" } });
  assert.equal(calls[0].url, "https://intranet.test/api/auth/login");
  assert.deepEqual(JSON.parse(calls[0].init.body), { userId: "stu1", userPw: "right" });
  assert.equal(calls[0].init.headers.Origin, "https://intranet.test");
  assert.match(calls[0].init.headers["User-Agent"], /^Mozilla\//);
  assert.equal(calls[1].url, "https://intranet.test/api/auth/logout");
  assert.equal(calls[1].init.headers.Authorization, "Bearer tok");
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
    assert.equal((await (await post({ id: "staff", pw: "pw" })).json()).role, role);
  }
});
