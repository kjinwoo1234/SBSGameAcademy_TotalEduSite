import { DASH_ROLES, ROLE_NAME, signOut } from "../data.js";
import { ROUTES } from "../routes.js";
import { PageName } from "../pageName.js";
import { useData } from "../state/data.jsx";
import { useNav } from "../state/nav.jsx";
import { useLive } from "../state/live.jsx";
import { useModal } from "../state/modal.jsx";

export function Header({ page }) {
  const { me, db, refresh } = useData();
  const { goTo } = useNav();
  const { stopRecording } = useLive();
  const { setModal } = useModal();
  const logout = () => {
    stopRecording();
    setModal(null);
    signOut(db);
    refresh();
  };
  return (
    <header className={me ? "in" : ""}><div className="wrap">
      <div className="top">
        <div className="brand">
          <b>{me ? `시범 지점 · ${ROLE_NAME[me.role]} 화면` : "전 지점 수업 사이트"}</b>
          <h1>SBS게임아카데미 수업 사이트</h1>
        </div>
        <div className="who">
          {me ? <>
            <span className={`pill ${me.role === "student" ? "p-stu" : "p-staff"}`}>{ROLE_NAME[me.role]}</span>
            <span>{me.name}</span>
            <button className="ghost" onClick={logout}>로그아웃</button>
          </> : page === PageName.LOGIN
            ? <button className="ghost" onClick={() => goTo(PageName.LANDING)}>수업 현황</button>
            : <button className="btn sm pri" onClick={() => goTo(PageName.LOGIN)}>로그인</button>}
        </div>
      </div>
      {me && <Tabs page={page} />}
    </div></header>
  );
}

function Tabs({ page }) {
  const { me } = useData();
  const { goTo } = useNav();
  const dash = DASH_ROLES.includes(me.role);
  const tabs = Object.keys(ROUTES[me.role]).filter(p => !(dash && page === PageName.HOME && p !== PageName.HOME));
  const homeLabel = me.role === "branch" ? "반 관리" : dash ? "대시보드" : PageName.HOME;
  return (
    <nav className="tabs">{tabs.map(p => (
      <button key={p} type="button" className={p === page ? "on" : ""} aria-current={p === page ? "page" : undefined} onClick={() => goTo(p)}>{p === PageName.HOME ? homeLabel : p}</button>
    ))}</nav>
  );
}
