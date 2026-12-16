import { useState } from "react";
import { DASH_ROLES, ROLE_NAME, isLive, isToday, myClasses } from "../data.js";
import { Empty, Kpi, useApp } from "../ui.jsx";
import { ClassCard } from "./Dash.jsx";

// ---------- 랜딩 (로그인 전 공개 수업 현황) ----------
// 공개 화면이라 학생 이름, 출결, 질문 내용은 보여 주지 않는다
export function LandingHero() {
  const { S } = useApp();
  return (
    <section className="stage hero"><div className="wrap stagein">
      <div><h2>지금 수업 현황</h2><span className="meta">시범 지점에서 운영 중인 반과 수업 진행 상황입니다. 수업 입장, 녹화본, 과제는 로그인 뒤에 볼 수 있습니다.</span></div>
      <div className="kpis">
        <Kpi label="운영 반" value={S.classes.length} sub="개" />
        <div className="kpi live"><small>지금 수업 중</small><b className="num">{S.classes.filter(isLive).length}</b><em>개 반</em></div>
        <Kpi label="오늘 수업" value={S.classes.filter(isToday).length} sub="개 반" />
        <Kpi label="수강생" value={S.classes.reduce((n, c) => n + c.students.length, 0)} sub="명" />
      </div>
    </div></section>
  );
}

const FILTERS = { 전체: () => true, "수업 중": isLive, 오늘: isToday };
export function LandingPage() {
  const { S, ui, setUi } = useApp();
  const list = S.classes.filter(FILTERS[ui.filter]);
  return <>
    <div className="row sp" style={{ marginBottom: 16 }}><h2 style={{ margin: 0 }}>수업 목록</h2>
      <div className="seg">{Object.keys(FILTERS).map(f => (
        <button key={f} className={f === ui.filter ? "on" : ""} aria-pressed={f === ui.filter} onClick={() => setUi({ filter: f })}>{f}</button>
      ))}</div>
    </div>
    {list.length ? <div className="grid">{list.map(c => <ClassCard key={c.id} c={c} />)}</div> : <Empty>{ui.filter} 조건에 맞는 반이 없습니다</Empty>}
  </>;
}

// ---------- 로그인 ----------
export function LoginPage() {
  const { S, ui, setUi, commit } = useApp();
  const [id, setId] = useState(""), [pw, setPw] = useState("");
  const login = e => {
    e.preventDefault();
    const a = S.accounts.find(a => a.id === id.trim());
    if (!a || !pw) { setUi({ loginErr: !a ? "없는 아이디입니다." : "비밀번호를 입력하세요." }); return; }
    S.user = a.id;
    setUi({ loginErr: "", loginView: false, page: "홈", classId: DASH_ROLES.includes(a.role) ? null : myClasses(S)[0]?.id || null });
    commit();
  };
  return (
    <div className="login">
      <div><h2>수업 사이트 로그인</h2>
        <p className="lead">지점에서 받은 아이디로 로그인하세요. 이 프로토타입은 비밀번호를 아무 값이나 넣어도 됩니다.</p>
        <ul><li>수업 입장과 녹화본 다시보기</li><li>출결·과제·질문을 한 곳에서</li><li>역할별로 필요한 것만 보이는 홈</li></ul>
        <p className="meta">가짜 계정 (누르면 입력칸이 채워집니다)</p>
        <div className="row">{S.accounts.filter(a => ["student", "teacher", "mentor", "admin", "hq"].includes(a.id) || a.made).map(a => (
          <button key={a.id} className="btn sm" onClick={() => { setId(a.id); setPw("1234"); }}>{a.name} · {ROLE_NAME[a.role]}</button>
        ))}</div>
      </div>
      <form className="card" onSubmit={login}>
        <label>아이디<input autoComplete="off" value={id} onChange={e => setId(e.target.value)} /></label>
        <label>비밀번호<input type="password" value={pw} onChange={e => setPw(e.target.value)} /></label>
        <div className="err">{ui.loginErr}</div>
        <button className="btn pri">로그인</button>
        <span className="meta">비밀번호를 잊었다면 지점 관리자에게 초기화를 요청하세요.</span>
      </form>
    </div>
  );
}
