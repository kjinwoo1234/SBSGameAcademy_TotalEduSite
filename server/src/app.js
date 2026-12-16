import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";

const MAX_LOGIN_BODY_BYTES = 10_000;  // 아이디·비밀번호만 오므로 이보다 크면 거절한다
const HTTP = { BAD_REQUEST: 400, NOT_FOUND: 404, TOO_LARGE: 413, SERVER_ERROR: 500 };

// 로그인 폼이 보낸 아이디·비밀번호를 받는다. 비밀번호는 로그에 남기지 않는다
export const app = new Hono().basePath("/api");

const tooLarge = c => c.json({ error: "요청이 너무 큽니다." }, HTTP.TOO_LARGE);

app.post("/login", bodyLimit({ maxSize: MAX_LOGIN_BODY_BYTES, onError: tooLarge }), async c => {
  const { id, pw } = (await c.req.json().catch(() => null)) ?? {};
  const user = typeof id === "string" ? id.trim() : "";
  if (!user || typeof pw !== "string" || !pw) return c.json({ error: "아이디와 비밀번호를 입력하세요." }, HTTP.BAD_REQUEST);

  console.log(new Date().toISOString(), "로그인 요청 받음:", user);
  return c.json({ id: user });
});

app.notFound(c => c.json({ error: "없는 주소입니다." }, HTTP.NOT_FOUND));
app.onError((e, c) => {
  console.error(e);
  return c.json({ error: "서버 오류입니다." }, HTTP.SERVER_ERROR);
});
