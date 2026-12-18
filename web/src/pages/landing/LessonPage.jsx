import { useEffect } from "react";
import { isoDateLabel } from "../../data.js";
import { PageName } from "../../pageName.js";
import { PUBLIC_CLASS_TABS } from "../../routes.js";
import { lessonCourse, nextSession, sessionDay } from "../../timetable.js";
import { Empty, LessonStatus } from "../../ui.jsx";
import { Stage } from "../../layout/Stage.jsx";
import { Curriculum } from "../class/Curriculum.jsx";
import { useData } from "../../state/data.jsx";
import { useNav } from "../../state/nav.jsx";

function LessonHome({ lesson, now }) {
  const next = nextSession(lesson, now);
  return (
    <div className="card lesson-page">
      <div className="row"><LessonStatus lesson={lesson} now={now} /><span className="meta">강사 {lesson.teacher || "미정"} · {lesson.classroom} · {lesson.days}</span></div>
      <span className="meta">수강 기간 {isoDateLabel(lesson.startDate)} ~ {isoDateLabel(lesson.endDate)} · 날짜별 일정은 인트라넷 시간표 기준입니다.</span>
      <p className="flush">{next ? <><b>다음 수업</b> {sessionDay(next, now)} · {next.startTime}~{next.endTime}</> : "남은 수업이 없습니다."}</p>
    </div>
  );
}

function LessonCurriculum({ course }) {
  return <div className="card"><Curriculum course={course} /></div>;
}

function MembersOnly() {
  const { me } = useData();
  const { goTo } = useNav();
  if (me) return <Empty>담당하는 수업에서만 볼 수 있습니다.</Empty>;
  return <Empty>로그인 뒤에 볼 수 있습니다. <button className="btn sm pri" onClick={() => goTo(PageName.LOGIN)}>로그인</button></Empty>;
}

const TAB_BODY = { [PageName.CLASS_HOME]: LessonHome, [PageName.CURRICULUM]: LessonCurriculum };

export function LessonPage({ lesson, tab }) {
  const { setRoute } = useNav();
  useEffect(() => { window.scrollTo(0, 0); }, [lesson]);
  const now = new Date(), course = lessonCourse(lesson, now);
  const Body = TAB_BODY[tab] ?? MembersOnly;
  return (
    <>
      <Stage course={course} page={tab} tabs={PUBLIC_CLASS_TABS} onTab={t => setRoute({ lessonTab: t })} />
      <main className="wrap"><Body lesson={lesson} course={course} now={now} /></main>
    </>
  );
}
