import { api } from "../api.js";
import { DASH_ROLES, ROLE_NAME, signOut } from "../data.js";
import { accessiblePages } from "../routes.js";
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
    api("logout", {}).catch(() => {});
  };
  return (
    <header><div className="wrap">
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
          </> : page !== PageName.LOGIN && <button className="btn sm pri" onClick={() => goTo(PageName.LOGIN)}>로그인</button>}
        </div>
      </div>
      <Tabs page={page} />
    </div></header>
  );
}

function Tabs({ page }) {
  const { me } = useData();
  const { goTo } = useNav();
  const homeLabel = me?.role === "branch" ? "반 관리" : DASH_ROLES.includes(me?.role) ? "대시보드" : PageName.HOME;
  const pages = accessiblePages(me?.role);
  const current = pages.includes(page) ? page : PageName.HOME;
  return (
    <nav className="tabs" aria-label="주 메뉴">{pages.map(p => (
      <button key={p} type="button" className={p === current ? "on" : ""} aria-current={p === page ? "page" : undefined} onClick={() => goTo(p)}>{p === PageName.HOME ? homeLabel : p}</button>
    ))}</nav>
  );
}
