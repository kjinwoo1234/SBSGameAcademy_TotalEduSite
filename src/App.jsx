import { useEffect, useReducer, useRef, useState } from "react";
import { ATT_MARK, DASH_ROLES, KEY, ROLE_NAME, cls, doneCount, load, me, myClasses, nextSession, seed, store } from "./data.js";
import { AppCtx } from "./ui.jsx";
import { LandingHero, LandingPage, LoginPage } from "./pages/Landing.jsx";
import { StudentDash, TeacherDash } from "./pages/Dash.jsx";
import ClassHome from "./pages/ClassHome.jsx";
import ClassPage, { CLASS_TABS } from "./pages/ClassPage.jsx";
import { BranchAccounts, BranchClasses, HqHome, MentorHome } from "./pages/Staff.jsx";
import ModalHost from "./Modals.jsx";

// 반 화면의 항목도 헤더 탭에 한 줄로 둔다 (하위 탭 없음)
const CLASS_PAGES = Object.fromEntries(CLASS_TABS.map(t => [t, ClassPage]));
const PAGES = {
  student: { 홈: StudentDash, "수업 홈": ClassHome, ...CLASS_PAGES },
  teacher: { 홈: TeacherDash, "수업 홈": ClassHome, ...CLASS_PAGES },
  mentor: { 홈: MentorHome, ...CLASS_PAGES },
  branch: { 홈: BranchClasses, 계정: BranchAccounts, ...CLASS_PAGES },
  hq: { 홈: HqHome },
};
const IDLE = { state: "idle", sec: 0, breakLeft: 0 };

export default function App() {
  // 가짜 데이터는 고친 뒤 commit()으로 저장하고 다시 그린다
  const data = useRef(null);
  data.current ??= load();
  const S = data.current;
  const [, bump] = useReducer(x => x + 1, 0);
  const [ui, setUiState] = useState({ page: "홈", classId: null, loginView: false, filter: "전체", loginErr: "" });
  const setUi = patch => setUiState(old => ({ ...old, ...patch }));
  const [live, setLive] = useState(IDLE);  // 녹화 상태는 새로고침하면 사라짐
  const [modal, setModal] = useState(null);
  const [toastMsg, setToastMsg] = useState({ text: "", on: false });
  const toastTimer = useRef();

  const commit = () => { store.setItem(KEY, JSON.stringify(S)); bump(); };
  const toast = text => {
    setToastMsg({ text, on: true });
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(t => ({ ...t, on: false })), 2200);
  };
  const resumeNow = () => { setLive(l => ({ ...l, state: "rec" })); toast("녹화를 다시 시작했습니다"); };

  // 녹화 중이면 초를 세고, 쉬는 시간이면 남은 시간을 줄인다
  useEffect(() => {
    if (live.state === "idle") return;
    const t = setInterval(() => setLive(l => l.state === "rec" ? { ...l, sec: l.sec + 1 } : l.state === "break" ? { ...l, breakLeft: l.breakLeft - 1 } : l), 1000);
    return () => clearInterval(t);
  }, [live.state]);
  // 쉬는 시간이 끝나면 저절로 다시 녹화한다 (재개를 잊는 실수 방지)
  useEffect(() => { if (live.state === "break" && live.breakLeft <= 0) resumeNow(); }, [live]);
  useEffect(() => {
    const onKey = e => { if (e.key === "Escape") setModal(null); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const u = me(S);
  const app = {
    S, u, ui, setUi, commit, toast, live, setLive, setModal, resumeNow,
    go: page => setUi({ page }),
    openClass: id => setUi({ classId: id, page: DASH_ROLES.includes(u.role) ? "수업 홈" : "커리큘럼" }),
    resetAll() {
      if (!confirm("가짜 데이터를 처음 상태로 되돌릴까요?")) return;
      setLive(IDLE); store.removeItem(KEY); data.current = seed(); setUi({ page: "홈" }); bump(); toast("처음 상태로 되돌렸습니다");
    },
    logout() { setLive(IDLE); setModal(null); S.user = null; commit(); },
    startClass(c) {
      const n = nextSession(c);
      if (n.status !== "수업 중") { n.status = "수업 중"; n.rec = "녹화 중"; setLive({ ...IDLE, state: "rec" }); }
      else setLive(l => ({ ...l, state: "rec" }));
      commit();
    },
    endClass(c) {
      const n = nextSession(c);
      c.students.forEach(name => { if (!n.att[name]) n.att[name] = "결석"; });
      n.status = "완료"; n.rec = "게시됨";
      setLive(IDLE); commit();
      toast(`${n.no}회차 수업을 마쳤습니다. 녹화본이 게시됐습니다 (가짜)`);
    },
  };

  const page = u && PAGES[u.role][ui.page] ? ui.page : "홈";
  const Page = u && PAGES[u.role][page];
  // 반 화면은 고른 반, 없으면 내 첫 반을 보여 준다
  const c = u && (cls(S, ui.classId) || myClasses(S)[0]);
  const showStage = c && (CLASS_TABS.includes(page) || page === "수업 홈");

  return (
    <AppCtx.Provider value={app}>
      {header(page)}
      {u ? showStage && stage(c) : !ui.loginView && <LandingHero />}
      <main className="wrap">{u ? <Page c={c} page={page} /> : ui.loginView ? <LoginPage /> : <LandingPage />}</main>
      <ModalHost modal={modal} />
      <div className={`toast ${toastMsg.on ? "on" : ""}`} role="status">{toastMsg.text}</div>
    </AppCtx.Provider>
  );

  // 안쪽 함수는 컴포넌트가 아니라 그리기 함수로 부른다 (매번 새 컴포넌트가 되어 다시 마운트되지 않게)
  function header(page) {
    const sub = u ? `시범 지점 · ${ROLE_NAME[u.role]} 화면` : "전 지점 수업 사이트 · 프로토타입";
    const dash = u && DASH_ROLES.includes(u.role);
    const tabs = u ? Object.keys(PAGES[u.role]).filter(p => !(dash && page === "홈" && p !== "홈")) : [];
    return (
      <header className={u ? "in" : ""}><div className="wrap">
        <div className="top">
          <div className="brand"><b>{sub}</b><h1>SBS게임아카데미 수업 사이트</h1></div>
          <div className="who">
            {u && <><span className={`pill ${u.role === "student" ? "p-stu" : "p-staff"}`}>{ROLE_NAME[u.role]}</span><span>{u.name}</span></>}
            <span className="pill p-demo">가짜 데이터</span>
            <button className="ghost" onClick={app.resetAll}>초기화</button>
            {u ? <button className="ghost" onClick={app.logout}>로그아웃</button>
              : ui.loginView ? <button className="ghost" onClick={() => setUi({ loginView: false })}>수업 현황</button>
              : <button className="btn sm pri" onClick={() => setUi({ loginView: true })}>로그인</button>}
          </div>
        </div>
        {u && <nav className="tabs">{tabs.map(p => (
          <a key={p} className={p === page ? "on" : ""} onClick={() => app.go(p)}>{p === "홈" ? (u.role === "branch" ? "반 관리" : dash ? "대시보드" : p) : p}</a>
        ))}</nav>}
      </div></header>
    );
  }

  // 반의 회차 진행을 보여 주는 남색 띠 (Track3의 stage)
  function stage(c) {
    const isStu = u.role === "student", n = nextSession(c), d = doneCount(c), mine = myClasses(S);
    return (
      <section className="stage"><div className="wrap stagein">
        <div className="row sp">
          <div>
            {mine.length > 1
              ? <select className="pick" aria-label="반 선택" value={c.id} onChange={e => setUi({ classId: e.target.value })}>
                  {mine.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
              : <h3>{c.name}</h3>}
            <span className="meta">강사 {c.teacher || "미정"} · {c.days} · 수강생 {c.students.length}명</span>
          </div>
          <div className="meta">진도 <b className="num" style={{ color: "#fff", fontSize: 20 }}>{d}</b> / {c.total}회차</div>
        </div>
        <div className="lane"><i style={{ width: d / c.total * 100 + "%" }} /></div>
        <div className="strip">{c.sessions.map(s => {
          let k = s.status === "완료" ? "done" : s === n ? "today" : "";
          if (isStu && s.att[u.name]) k = ATT_MARK[s.att[u.name]];
          return <div key={s.no} className={`tile ${k}`} title={`${s.no}회차 ${s.topic} · ${s.date}`}>{s.no}</div>;
        })}</div>
        <div className="legend">{isStu
          ? <><span><i style={{ background: "var(--mint)" }} />출석·지각</span><span><i style={{ background: "var(--blue)" }} />공결</span><span><i style={{ background: "var(--pink)" }} />결석</span><span><i style={{ background: "var(--yel)" }} />다음 수업</span></>
          : <><span><i style={{ background: "#24405A" }} />완료</span><span><i style={{ background: "var(--yel)" }} />다음 수업</span><span><i style={{ background: "#1C2A44", border: "1px solid #2B3B58" }} />예정</span></>}
        </div>
      </div></section>
    );
  }
}
