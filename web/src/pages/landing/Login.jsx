import { useState } from "react";
import { api } from "../../api.js";
import { ROLE_NAME } from "../../data.js";

export function LoginPage() {
  const [id, setId] = useState("");
  const [pw, setPw] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  const login = async e => {
    e.preventDefault();
    if (!id.trim() || !pw) return setErr("아이디와 비밀번호를 입력하세요.");

    setBusy(true);
    try {
      const res = await api("login", { id: id.trim(), pw });
      setErr(`인트라넷 로그인 성공: ${res.name} · ${ROLE_NAME[res.role]} · ${res.place.name}`);
    } catch (error) {
      setErr(error.message);
    } finally {
      setBusy(false);
      setPw("");
    }
  };
  return (
    <main className="wrap"><div className="login">
      <div><h2>수업 사이트 로그인</h2>
        <p className="lead">인트라넷 아이디와 비밀번호로 로그인하세요.</p>
        <ul><li>수업 입장과 녹화본 다시보기</li><li>출결·과제·질문을 한 곳에서</li><li>역할별로 필요한 것만 보이는 홈</li></ul>
      </div>
      <form className="card" onSubmit={login}>
        <label>아이디<input autoComplete="off" value={id} onChange={e => setId(e.target.value)} /></label>
        <label>비밀번호<input type="password" value={pw} onChange={e => setPw(e.target.value)} /></label>
        <div className="err" aria-live="polite">{err}</div>
        <button className="btn pri" disabled={busy}>{busy ? "확인 중…" : "로그인"}</button>
        <span className="meta">비밀번호는 인트라넷 확인에만 쓰고 저장하지 않습니다.</span>
      </form>
    </div></main>
  );
}
