import { PERCENT, doneCount, nextSession } from "../../data.js";
import { Empty, Kpi, Tag } from "../../ui.jsx";
import { useSubmitAsg } from "./classHelpers.js";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

export function StudentClassHome({ course }) {
  const { me } = useData();
  const { toast } = useToast();
  const submitAsg = useSubmitAsg();
  const next = nextSession(course), todo = course.assignments.filter(assignment => !assignment.submitted.includes(me.name));
  const att = course.sessions.filter(session => session.att[me.name]), absent = att.filter(session => session.att[me.name] === "결석").length;
  const unanswered = course.questions.filter(question => question.who === me.name && !question.answer).length;
  const running = next?.status === "수업 중";
  return (
    <>
      <div className="kpis">
        <Kpi label="출석률" value={att.length ? Math.round((att.length - absent) / att.length * PERCENT) + "%" : "-"} sub={`결석 ${absent}회`} alert={absent > 0} />
        <Kpi label="남은 과제" value={todo.length} sub="건" alert={todo.length > 0} />
        <Kpi label="답변 대기 질문" value={unanswered} sub="건" />
        <Kpi label="진도" value={`${doneCount(course)}/${course.total}`} sub="회차" />
      </div>
      <div className="grid">
        <div className="card"><span className="meta">다음 수업</span>
          {next ? <>
            <div className="when num">{next.date} {running && <Tag kind="red">수업 중</Tag>}</div>
            <p className="next-topic">{next.no}회차 · {next.topic}</p>
            <button className="btn pri" disabled={!running} onClick={() => toast("디스코드 수업 채널로 이동합니다 (가짜)")}>수업 입장 (디스코드)</button>
            {!running && <> <span className="meta">수업이 시작되면 열립니다</span></>}
          </> : <Empty>모든 회차가 끝났습니다.</Empty>}
        </div>
        <div className="card"><h3>할 일</h3>{todo.length ? <ul className="list">{todo.map(assignment => (
          <li key={assignment.title + assignment.due}><span>{assignment.title}<br /><span className="meta">마감 {assignment.due}</span></span><button className="btn sm pri" onClick={() => submitAsg(assignment)}>제출</button></li>
        ))}</ul> : <Empty>남은 과제가 없습니다</Empty>}</div>
      </div>
    </>
  );
}
