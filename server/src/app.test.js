import { test } from "node:test";
import assert from "node:assert/strict";
import { app } from "./app.js";

const post = body => app.request("/api/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

test("폼에서 보낸 아이디를 받아 돌려준다", async () => {
  const res = await post({ id: " stu1 ", pw: "pw" });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { id: "stu1" });
});

test("빈 값이나 JSON이 아니면 400", async () => {
  assert.equal((await post({ id: "stu1", pw: "" })).status, 400);
  assert.equal((await post("not json")).status, 400);
  assert.equal((await post(null)).status, 400);
});

test("너무 큰 요청은 413", async () => {
  assert.equal((await post({ id: "a".repeat(20_000), pw: "pw" })).status, 413);
});

test("없는 경로는 404", async () => {
  assert.equal((await app.request("/api/nope")).status, 404);
});
