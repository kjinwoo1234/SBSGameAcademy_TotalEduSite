import { doneCount, isLive, isToday, myClasses, nextSession } from "../data.js";
import { Bar, ClassStatus, Empty, Kpi, Tag, useApp } from "../ui.jsx";
import { ClassReqList } from "./Staff.jsx";

// 반 카드. link면 (학생·강사 대시보드) 눌러서 수업에 들어가고 내 할 일 태그를 붙인다
export function ClassCard({ c, link = false }) {
  const { u, openClass } = useApp();
  const n = nextSession(c), d = doneCount(c), on = isLive(c);
  let extra = [];
  if (link) {
    const todo = c.assignments.filter(a => !a.submitted.includes(u.name)).length, unanswered = c.questions.filter(q => !q.answer).length;
    extra = (u.role === "student"
      ? [todo > 0 && <Tag key="a" kind="amb">남은 과제 {todo}건</Tag>, c.questions.some(q => q.who === u.name && !q.answer) && <Tag key="q">답변 대기 질문</Tag>]
      : [unanswered > 0 && <Tag key="q" kind="amb">미답변 질문 {unanswered}건</Tag>, c.sessions.some(s => s.rec === "녹화 없음") && <Tag key="r" kind="red">녹화 누락</Tag>]
    ).filter(Boolean);
  }
  const linkProps = link ? { role: "link", tabIndex: 0, onClick: () => openClass(c.id), onKeyDown: e => { if (e.key === "Enter") openClass(c.id); } } : {};
  return (
    <div className={`card ccard ${link ? "link" : ""} ${on ? "on" : ""}`} {...linkProps}>
      <div className="row sp"><ClassStatus c={c} /><span className="meta">수강생 {c.students.length}명</span></div>
      <div><h3>{c.name}</h3><span className="meta">강사 {c.teacher || "미정"} · {c.days}</span></div>
      <div><div className="row sp meta"><span>진도</span><span className="num">{d} / {c.total}회차</span></div><Bar p={d / c.total * 100} /></div>
      <div className="next">{!n ? "모든 회차가 끝났습니다." : <><b>{on ? "지금" : n.date}</b> · {n.no}회차 {n.topic}</>}</div>
      {extra.length > 0 && <div className="row">{extra}</div>}
    </div>
  );
}

// ---------- 학생·강사 대시보드: 로그인하면 내 수업 목록을 먼저 보고, 수업을 눌러 들어간다 ----------
export function StudentDash() {
  const { S, u } = useApp(), cs = myClasses(S);
  const todo = cs.reduce((n, c) => n + c.assignments.filter(a => !a.submitted.includes(u.name)).length, 0);
  const waiting = cs.reduce((n, c) => n + c.questions.filter(q => q.who === u.name && !q.answer).length, 0);
  return <>
    <h2>안녕하세요, {u.name}님</h2><p className="lead">수업을 누르면 커리큘럼, 공지, 과제, 녹화본을 볼 수 있습니다.</p>
    <div className="kpis">
      <Kpi label="듣는 수업" value={cs.length} sub="개" />
      <Kpi label="지금 수업 중" value={cs.filter(isLive).length} sub="개" alert={cs.some(isLive)} />
      <Kpi label="남은 과제" value={todo} sub="건" alert={todo > 0} />
      <Kpi label="답변 대기 질문" value={waiting} sub="건" />
    </div>
    {cs.length ? <div className="grid">{cs.map(c => <ClassCard key={c.id} c={c} link />)}</div> : <Empty>아직 등록된 수업이 없습니다. 지점에 문의하세요.</Empty>}
  </>;
}

export function TeacherDash() {
  const { S, u, setModal } = useApp(), cs = myClasses(S);
  const unanswered = cs.reduce((n, c) => n + c.questions.filter(q => !q.answer).length, 0);
  const missingRec = cs.reduce((n, c) => n + c.sessions.filter(s => s.rec === "녹화 없음").length, 0);
  return <>
    <div className="row sp"><h2 style={{ margin: 0 }}>안녕하세요, {u.name}님</h2><button className="btn pri" onClick={() => setModal({ kind: "create" })}>개설 요청</button></div>
    <p className="lead">수업을 누르면 수업 시작·종료와 출석 체크, 커리큘럼, 공지, 과제를 다룰 수 있습니다.</p>
    <div className="kpis">
      <Kpi label="담당 수업" value={cs.length} sub="개" />
      <Kpi label="오늘 수업" value={cs.filter(isToday).length} sub="개" />
      <Kpi label="미답변 질문" value={unanswered} sub="건" alert={unanswered > 0} />
      <Kpi label="녹화 누락" value={missingRec} sub="회차" alert={missingRec > 0} />
    </div>
    {cs.length ? <div className="grid">{cs.map(c => <ClassCard key={c.id} c={c} link />)}</div> : <Empty>담당 수업이 없습니다. [개설 요청]으로 내 수업을 요청할 수 있습니다.</Empty>}
    <ClassReqList list={S.classRequests.filter(r => r.teacher === u.name)} manage={false} />
  </>;
}
