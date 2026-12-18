export async function api(path, body) {
  const res = await fetch("/api/" + path, body === undefined ? undefined : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => { throw new Error("서버에 연결할 수 없습니다."); });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "서버 오류입니다.");
  return data;
}
