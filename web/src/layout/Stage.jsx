import { ATT_MARK, doneCount, myClasses, nextSession, progressPct } from "../data.js";
import { useData } from "../state/data.jsx";
import { useNav } from "../state/nav.jsx";
import { classSubPages } from "../routes.js";

const STUDENT_LEGEND = [["O", "출석·지각·조퇴"], ["R", "공결"], ["X", "결석"], ["today", "다음 수업"]];
const STAFF_LEGEND = [["done", "완료"], ["today", "다음 수업"], ["", "예정"]];

export function Stage({ course, page, tabs, onTab }) {
  const { db, me } = useData();
  const { setRoute, goTo } = useNav();
  const isStu = me?.role === "student", next = nextSession(course), finished = doneCount(course), mine = me ? myClasses(db) : [];
  const subPages = tabs ?? classSubPages(me.role), openTab = onTab ?? goTo;
  const tileKind = session => {
    if (isStu && session.att[me.name]) return ATT_MARK[session.att[me.name]];
    return session.status === "완료" ? "done" : session === next ? "today" : "";
  };
  return (
    <section className="stage"><div className="wrap stagein">
      {subPages.length > 0 && <nav className="tabs subtabs" aria-label="수업 메뉴">{subPages.map(p => (
        <button key={p} type="button" className={p === page ? "on" : ""} aria-current={p === page ? "page" : undefined} onClick={() => openTab(p)}>{p}</button>
      ))}</nav>}
      <div className="row sp">
        <div>
          {mine.length > 1 && mine.includes(course)
            ? <select className="pick" aria-label="반 선택" value={course.id} onChange={e => setRoute({ classId: e.target.value })}>
              {mine.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select>
            : <h3>{course.name}</h3>}
          <span className="meta">강사 {course.teacher || "미정"} · {course.days}{course.students && ` · 수강생 ${course.students.length}명`}</span>
        </div>
        <div className="meta">진도 <b className="num stage-count">{finished}</b> / {course.total}회차</div>
      </div>
      <div className="lane"><i style={{ width: progressPct(course) + "%" }} /></div>
      <div className="strip">{course.sessions.map(session => (
        <div key={session.no} className={`tile ${tileKind(session)}`} title={`${session.no}회차 ${session.topic} · ${session.date}`}>{session.no}</div>
      ))}</div>
      <div className="legend">{(isStu ? STUDENT_LEGEND : STAFF_LEGEND).map(([kind, label]) => (
        <span key={label}><i className={`tile ${kind}`} />{label}</span>
      ))}</div>
    </div></section>
  );
}
