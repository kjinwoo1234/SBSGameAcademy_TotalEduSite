import { useEffect, useState } from "react";
import { api } from "../../api.js";
import { isoDateLabel } from "../../data.js";
import { fetchedLabel, inLesson, notStarted, runsOn } from "../../timetable.js";
import { Empty, Kpi, RecTag, Tag } from "../../ui.jsx";
import { useNav } from "../../state/nav.jsx";

function LandingHero({ lessons, now }) {
  return (
    <section className="stage hero">
      <div className="wrap stagein">
        <div><h2>지금 수업 현황</h2><span className="meta">인트라넷 시간표에 있는 이 지점의 수업입니다. 수업 입장, 녹화본, 과제는 로그인 뒤에 볼 수 있습니다.</span></div>
        <div className="kpis">
          <Kpi label="수업" value={lessons.length} sub="개" />
          <div className="kpi live"><small>지금 수업 중</small><b className="num">{lessons.filter(l => inLesson(l, now)).length}</b><em>개</em></div>
          <Kpi label="오늘 수업" value={lessons.filter(l => runsOn(l, now)).length} sub="개" />
        </div>
      </div>
    </section>
  );
}

function LessonStatus({ lesson, now }) {
  if (inLesson(lesson, now)) return <RecTag>수업 중</RecTag>;
  if (runsOn(lesson, now)) return <Tag kind="amb">오늘 수업</Tag>;
  return notStarted(lesson, now) ? <Tag>개강 예정</Tag> : <Tag kind="ok">진행 중</Tag>;
}

function LessonCard({ lesson, now }) {
  const liveNow = inLesson(lesson, now);
  return (
    <div className={`card ccard ${liveNow ? "on" : ""}`}>
      <div className="row sp">
        <LessonStatus lesson={lesson} now={now} />
        <span className="meta">{lesson.classroom}</span>
      </div>
      <h3>{lesson.subject}</h3>
      <div className="next"><b>{lesson.days}</b> · {lesson.startTime}~{lesson.endTime}</div>
      <span className="meta">{isoDateLabel(lesson.startDate)} ~ {isoDateLabel(lesson.endDate)}</span>
    </div>
  );
}

const lessonKey = l => [l.subject, l.classroom, l.days, l.startTime, l.startDate].join("|");

export function LandingPage() {
  const { route, setRoute } = useNav();
  const [timetable, setTimetable] = useState(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api("timetable").then(setTimetable, e => setErr(e.message));
  }, []);

  const now = new Date();
  const lessons = timetable?.classes ?? [];
  const filters = { 전체: () => true, "수업 중": l => inLesson(l, now), 오늘: l => runsOn(l, now) };
  const list = lessons.filter(filters[route.filter]);
  const emptyText = err || (!timetable ? "시간표를 불러오는 중입니다" : `${route.filter} 조건에 맞는 수업이 없습니다`);
  const body = list.length
    ? <div className="grid">{list.map(l => <LessonCard key={lessonKey(l)} lesson={l} now={now} />)}</div>
    : <Empty>{emptyText}</Empty>;
  return (
    <>
      <LandingHero lessons={lessons} now={now} />
      <main className="wrap">
        <div className="row sp gap-b">
          <div><h2 className="flush">수업 목록</h2>{timetable && <span className="meta">인트라넷 기준 {fetchedLabel(timetable.fetchedAt)}</span>}</div>
          <div className="seg">{Object.keys(filters).map(filter => (
            <button key={filter} className={filter === route.filter ? "on" : ""} aria-pressed={filter === route.filter} onClick={() => setRoute({ filter: filter })}>{filter}</button>
          ))}</div>
        </div>
        <div aria-live="polite">{body}</div>
      </main>
    </>
  );
}
