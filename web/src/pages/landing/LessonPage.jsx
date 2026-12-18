import { useEffect, useRef } from "react";
import { isoDateLabel } from "../../data.js";
import { lessonListPage } from "../../routes.js";
import { nextSession, sessionDay, sessionState } from "../../timetable.js";
import { LessonStatus, RecTag, Tag } from "../../ui.jsx";
import { useData } from "../../state/data.jsx";
import { useNav } from "../../state/nav.jsx";

function SessionTag({ session, next, now }) {
  const state = sessionState(session, now);
  if (state === "done") return <Tag>끝남</Tag>;
  if (state === "live") return <RecTag>수업 중</RecTag>;
  return session === next ? <Tag kind="amb">다음 수업</Tag> : null;
}

export function LessonPage({ lesson }) {
  const { me } = useData();
  const { goTo } = useNav();
  const heading = useRef(null);
  useEffect(() => heading.current.focus(), []);
  const now = new Date(), next = nextSession(lesson, now);
  return (
    <main className="wrap"><section className="card lesson-page" aria-labelledby="lesson-title">
      <div className="row sp">
        <h2 id="lesson-title" className="flush" ref={heading} tabIndex={-1}>{lesson.subject}</h2>
        <button className="btn sm" onClick={() => goTo(lessonListPage(me?.role))}>수업 목록</button>
      </div>
      <div className="row"><LessonStatus lesson={lesson} now={now} /><span className="meta">강사 {lesson.teacher || "미정"} · {lesson.classroom} · {lesson.days}</span></div>
      <span className="meta">수강 기간 {isoDateLabel(lesson.startDate)} ~ {isoDateLabel(lesson.endDate)} · 날짜별 일정은 인트라넷 시간표 기준입니다.</span>
      <div className="scroll"><table><tbody>
        <tr><th>날짜</th><th>시간</th><th>상태</th></tr>
        {lesson.sessions.map(session => (
          <tr key={session.date}><td>{sessionDay(session, now)}</td><td className="num">{session.startTime}~{session.endTime}</td><td><SessionTag session={session} next={next} now={now} /></td></tr>
        ))}
      </tbody></table></div>
      {!me && <p className="meta flush">수업 입장, 녹화본, 과제는 로그인 뒤에 볼 수 있습니다.</p>}
    </section></main>
  );
}
