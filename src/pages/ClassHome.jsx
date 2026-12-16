import { ATT_OPTS, accountOf, clock, doneCount, nextSession } from "../data.js";
import { Empty, Kpi, RecTag, Tag, useApp } from "../ui.jsx";

// ---------- 수업 홈: 수업을 고른 뒤 첫 탭 ----------
export default function ClassHome({ c }) {
  const { u } = useApp();
  if (!c) return <Empty>볼 수 있는 수업이 없습니다.</Empty>;
  return u.role === "student" ? <StudentClass c={c} /> : <TeacherClass c={c} />;
}

export function submitAsg(app, a) {
  if (!a.submitted.includes(app.u.name)) a.submitted.push(app.u.name);
  app.commit(); app.toast("제출했습니다 (가짜 파일)");
}

function StudentClass({ c }) {
  const app = useApp(), { u, toast } = app;
  const n = nextSession(c), todo = c.assignments.filter(a => !a.submitted.includes(u.name));
  const att = c.sessions.filter(s => s.att[u.name]), absent = att.filter(s => s.att[u.name] === "결석").length;
  const unanswered = c.questions.filter(q => q.who === u.name && !q.answer).length;
  const running = n?.status === "수업 중";
  return <>
    <div className="kpis">
      <Kpi label="출석률" value={att.length ? Math.round((att.length - absent) / att.length * 100) + "%" : "-"} sub={`결석 ${absent}회`} alert={absent > 0} />
      <Kpi label="남은 과제" value={todo.length} sub="건" alert={todo.length > 0} />
      <Kpi label="답변 대기 질문" value={unanswered} sub="건" />
      <Kpi label="진도" value={`${doneCount(c)}/${c.total}`} sub="회차" />
    </div>
    <div className="grid">
      <div className="card"><span className="meta">다음 수업</span>
        {n ? <>
          <div className="when num">{n.date} {running && <Tag kind="red">수업 중</Tag>}</div>
          <p style={{ margin: "0 0 14px" }}>{n.no}회차 · {n.topic}</p>
          <button className="btn pri" disabled={!running} onClick={() => toast("디스코드 수업 채널로 이동합니다 (가짜)")}>수업 입장 (디스코드)</button>
          {!running && <> <span className="meta">수업이 시작되면 열립니다</span></>}
        </> : <Empty>모든 회차가 끝났습니다.</Empty>}
      </div>
      <div className="card"><h3>할 일</h3>{todo.length ? <ul className="list">{todo.map(a => (
        <li key={a.title + a.due}><span>{a.title}<br /><span className="meta">마감 {a.due}</span></span><button className="btn sm pri" onClick={() => submitAsg(app, a)}>제출</button></li>
      ))}</ul> : <Empty>남은 과제가 없습니다</Empty>}</div>
    </div>
  </>;
}

// 강사 수업 홈: 수업 진행 (시작·쉬는 시간·종료, 출석 체크)
function TeacherClass({ c }) {
  const { live, startClass, endClass, resumeNow, setModal } = useApp();
  const n = nextSession(c);
  if (!n) return <div className="card"><Empty>모든 회차가 끝났습니다.</Empty></div>;
  const running = n.status === "수업 중";
  return (
    <div className="card">
      <div className="row sp"><div><span className="meta">{n.date} · 수업 시작을 누르면 녹화가 시작되고 출석 체크가 열립니다</span>
        <h3 style={{ margin: "2px 0 0" }}>{n.no}회차 · {n.topic}</h3></div>
        <div className="row"><LiveText running={running} /></div></div>
      <div className="row" style={{ marginTop: 14 }}>
        {running && live.state === "break"
          ? <button className="btn pri" onClick={resumeNow}>지금 재개</button>
          : <button className="btn pri" onClick={() => startClass(c)} disabled={running && live.state === "rec"}>{running ? "녹화 이어가기" : "수업 시작"}</button>}
        <button className="btn" onClick={() => setModal({ kind: "break" })} disabled={!(running && live.state === "rec")}>쉬는 시간</button>
        <button className="btn rec" onClick={() => endClass(c)} disabled={!running}>수업 종료</button>
      </div>
      {running && <AttendanceForm c={c} n={n} />}
    </div>
  );
}

function LiveText({ running }) {
  const { live } = useApp();
  if (!running) return <Tag>녹화 전</Tag>;
  if (live.state === "break") return <span className="tag t-amb">쉬는 시간 · <span className="num">{clock(Math.max(live.breakLeft, 0))}</span> 뒤 녹화 자동 재개</span>;
  if (live.state !== "rec") return <Tag kind="amb">녹화 끊김 · 녹화 이어가기를 누르세요</Tag>;  // 새로고침 등으로 타이머가 사라진 경우
  return <RecTag>녹화 중 <span className="num">{clock(live.sec)}</span></RecTag>;
}

function AttendanceForm({ c, n }) {
  const { S, commit } = useApp();
  if (!c.students.length) return <div style={{ marginTop: 16 }}><Empty>수강생이 없습니다.</Empty></div>;
  const mark = (name, v) => { n.att[name] = v; commit(); };
  const allPresent = () => { c.students.forEach(s => n.att[s] = "출석"); commit(); };
  return <>
    <div className="row sp" style={{ marginTop: 20 }}><h3 style={{ margin: 0 }}>출석 체크</h3><button className="btn sm" onClick={allPresent}>전원 출석</button></div>
    <div className="scroll"><table><tbody>
      <tr><th>학생</th><th>수강</th><th>상태</th></tr>
      {c.students.map(name => {
        const cur = n.att[name] || "결석";
        return <tr key={name}><td>{name}</td><td><Tag>{accountOf(S, name)?.where || ""}</Tag></td><td><div className="seg">
          {ATT_OPTS.map(o => <button key={o} className={cur === o ? "on" : ""} aria-pressed={cur === o} onClick={() => mark(name, o)}>{o}</button>)}
        </div></td></tr>;
      })}
    </tbody></table></div>
  </>;
}
