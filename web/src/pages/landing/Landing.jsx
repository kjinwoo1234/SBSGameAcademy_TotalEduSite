import { isLive, isToday } from "../../data.js";
import { Empty, Kpi } from "../../ui.jsx";
import { ClassCard } from "../../components/ClassCard.jsx";
import { useData } from "../../state/data.jsx";
import { useNav } from "../../state/nav.jsx";

function LandingHero() {
  const { db } = useData();
  return (
    <section className="stage hero">
      <div className="wrap stagein">
        <div><h2>지금 수업 현황</h2><span className="meta">시범 지점에서 운영 중인 반과 수업 진행 상황입니다. 수업 입장, 녹화본, 과제는 로그인 뒤에 볼 수 있습니다.</span></div>
        <div className="kpis">
          <Kpi label="운영 반" value={db.classes.length} sub="개" />
          <div className="kpi live"><small>지금 수업 중</small><b className="num">{db.classes.filter(isLive).length}</b><em>개 반</em></div>
          <Kpi label="오늘 수업" value={db.classes.filter(isToday).length} sub="개 반" />
          <Kpi label="수강생" value={db.classes.reduce((sum, course) => sum + course.students.length, 0)} sub="명" />
        </div>
      </div>
    </section>
  );
}

const FILTERS = { 전체: () => true, "수업 중": isLive, 오늘: isToday };
export function LandingPage() {
  const { db } = useData();
  const { route, setRoute } = useNav();
  const list = db.classes.filter(FILTERS[route.filter]);
  return (
    <>
      <LandingHero />
      <main className="wrap">
        <div className="row sp gap-b"><h2 className="flush">수업 목록</h2>
          <div className="seg">{Object.keys(FILTERS).map(filter => (
            <button key={filter} className={filter === route.filter ? "on" : ""} aria-pressed={filter === route.filter} onClick={() => setRoute({ filter: filter })}>{filter}</button>
          ))}</div>
        </div>
        {list.length ? <div className="grid">{list.map(course => <ClassCard key={course.id} course={course} />)}</div> : <Empty>{route.filter} 조건에 맞는 반이 없습니다</Empty>}
      </main>
    </>
  );
}
