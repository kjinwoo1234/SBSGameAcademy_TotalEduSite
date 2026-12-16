import { doneCount, isLive, nextSession, progressPct } from "../data.js";
import { Bar, ClassStatus, Tag } from "../ui.jsx";
import { useData } from "../state/data.jsx";
import { useNav } from "../state/nav.jsx";

export function ClassCard({ course, link = false }) {
  const { me } = useData();
  const { openClass } = useNav();
  const next = nextSession(course), finished = doneCount(course), liveNow = isLive(course);
  let extra = [];
  if (link) {
    const todo = course.assignments.filter(a => !a.submitted.includes(me.name)).length, unanswered = course.questions.filter(q => !q.answer).length;
    extra = (me.role === "student"
      ? [todo > 0 && <Tag key="a" kind="amb">남은 과제 {todo}건</Tag>, course.questions.some(q => q.who === me.name && !q.answer) && <Tag key="q">답변 대기 질문</Tag>]
      : [unanswered > 0 && <Tag key="q" kind="amb">미답변 질문 {unanswered}건</Tag>, course.sessions.some(s => s.rec === "녹화 없음") && <Tag key="r" kind="red">녹화 누락</Tag>]
    ).filter(Boolean);
  }
  const linkProps = link ? { role: "link", tabIndex: 0, onClick: () => openClass(course.id), onKeyDown: e => { if (e.key === "Enter") openClass(course.id); } } : {};
  return (
    <div className={`card ccard ${link ? "link" : ""} ${liveNow ? "on" : ""}`} {...linkProps}>
      <div className="row sp"><ClassStatus course={course} /><span className="meta">수강생 {course.students.length}명</span></div>
      <div><h3>{course.name}</h3><span className="meta">강사 {course.teacher || "미정"} · {course.days}</span></div>
      <div><div className="row sp meta"><span>진도</span><span className="num">{finished} / {course.total}회차</span></div><Bar p={progressPct(course)} /></div>
      <div className="next">{!next ? "모든 회차가 끝났습니다." : <><b>{liveNow ? "지금" : next.date}</b> · {next.no}회차 {next.topic}</>}</div>
      {extra.length > 0 && <div className="row">{extra}</div>}
    </div>
  );
}
