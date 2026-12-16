import { useState } from "react";
import { ATT_MARK, absentRun, accountOf, pendingReq, today } from "../data.js";
import { Empty, Tag, useApp } from "../ui.jsx";
import { submitAsg } from "./ClassHome.jsx";
import { RequestList } from "./Staff.jsx";

export const CLASS_TABS = ["커리큘럼", "공지", "과제", "질문", "녹화본", "출결"];
const TABS = { 커리큘럼: Curriculum, 공지: Notices, 과제: Assignments, 질문: Questions, 녹화본: Recordings, 출결: Attendance };

// ---------- 반 페이지 ----------
export default function ClassPage({ c, page }) {
  const { u } = useApp();
  if (!c) return <Empty>볼 수 있는 반이 없습니다.</Empty>;
  const Body = TABS[page];
  const canTeach = u.role === "teacher" || u.role === "branch", canReq = u.role === "teacher" && c.teacher === u.name;
  return <div className="card"><Body c={c} canTeach={canTeach} canReq={canReq} /></div>;
}

const done = c => c.sessions.filter(s => s.status === "완료");
// 입력칸 하나짜리 폼: 값을 받아 처리하고 칸을 비운다
const onePost = fn => e => { e.preventDefault(); fn(new FormData(e.target)); e.target.reset(); };

function Curriculum({ c }) {
  return <div className="scroll"><table><tbody>
    <tr><th>회차</th><th>날짜</th><th>주제</th><th>상태</th></tr>
    {c.sessions.map(s => <tr key={s.no}><td className="num">{s.no}</td><td className="num">{s.date}</td><td>{s.topic}</td>
      <td><Tag kind={s.status === "완료" ? "ok" : s.status === "수업 중" ? "red" : ""}>{s.status}</Tag></td></tr>)}
  </tbody></table></div>;
}

function Notices({ c, canTeach }) {
  const { commit, toast } = useApp();
  const add = onePost(f => { c.notices.unshift({ title: f.get("title"), date: today() }); commit(); toast("공지를 올렸습니다"); });
  return <>
    {canTeach && <form className="row" onSubmit={add} style={{ marginBottom: 12 }}><input name="title" placeholder="공지 제목" required /><button className="btn pri">공지 올리기</button></form>}
    {c.notices.length ? <ul className="list">{c.notices.map((n, i) => <li key={i}>{n.title}<span className="meta">{n.date}</span></li>)}</ul> : <Empty>공지가 없습니다</Empty>}
  </>;
}

function Assignments({ c, canTeach }) {
  const app = useApp(), { u, commit, toast } = app;
  const add = onePost(f => { c.assignments.push({ title: f.get("title"), due: f.get("due"), submitted: [] }); commit(); toast("과제를 냈습니다"); });
  return <>
    {canTeach && <form className="row" onSubmit={add} style={{ marginBottom: 12 }}><input name="title" placeholder="과제 제목" required />
      <select name="due" style={{ flex: "0 0 auto" }}>{c.sessions.filter(s => s.status !== "완료").slice(0, 10).map(s => <option key={s.no}>{s.date}</option>)}</select>
      <button className="btn pri">과제 내기</button></form>}
    {c.assignments.length ? <ul className="list">{c.assignments.map((a, i) => (
      <li key={i}><span>{a.title}<br /><span className="meta">마감 {a.due}</span></span><span>{u.role === "student"
        ? (a.submitted.includes(u.name) ? <Tag kind="ok">제출함</Tag> : <button className="btn sm pri" onClick={() => submitAsg(app, a)}>제출</button>)
        : <><span className="num">{a.submitted.length}/{c.students.length}</span> <span className="meta">제출</span></>}</span></li>
    ))}</ul> : <Empty>과제가 없습니다</Empty>}
  </>;
}

function Questions({ c, canTeach }) {
  const { u, commit, toast } = useApp();
  const ask = onePost(f => { c.questions.unshift({ who: u.name, title: f.get("title"), answer: "" }); commit(); toast("질문을 올렸습니다"); });
  const answer = q => { const t = prompt("답변 내용"); if (t) { q.answer = t; commit(); toast("답변했습니다"); } };
  return <>
    {u.role === "student" && <form className="row" onSubmit={ask} style={{ marginBottom: 12 }}><input name="title" placeholder="질문 내용" required /><button className="btn pri">질문하기</button></form>}
    {c.questions.length ? <ul className="list">{c.questions.map((q, i) => (
      <li key={i} style={{ alignItems: "flex-start" }}><div><b>{q.title}</b> <span className="meta">{q.who}</span>{q.answer && <div className="ans">{q.answer}</div>}</div>
        <span>{q.answer ? <Tag kind="ok">답변 완료</Tag> : canTeach || u.role === "mentor" ? <button className="btn sm" onClick={() => answer(q)}>답변</button> : <Tag kind="amb">미답변</Tag>}</span></li>
    ))}</ul> : <Empty>질문이 없습니다</Empty>}
  </>;
}

function Recordings({ c }) {
  const { toast } = useApp(), list = done(c);
  if (!list.length) return <Empty>녹화본이 없습니다</Empty>;
  return <div className="vgrid">{list.slice().reverse().map(s => {
    const posted = s.rec === "게시됨";
    return <div key={s.no} className="vcard">
      <a className="thumb" onClick={() => posted && toast(`${s.no}회차 녹화본 재생 (가짜)`)}><span className="tn num">{s.no}</span>{posted && <span className="play">▶</span>}<span className="tt">{s.topic}</span></a>
      <div className="vb"><span className="meta">{s.date}</span>{posted ? <Tag kind="ok">다시보기</Tag> : <Tag kind="red">{s.rec}</Tag>}</div>
    </div>;
  })}</div>;
}

// ---------- 출결: 담당 강사는 회차 열을 눌러 그 수업의 출결 수정 요청을 보낸다 ----------
function Attendance({ c, canReq }) {
  const { S, u, setModal, toast } = useApp();
  const [hov, setHov] = useState(null);
  const cols = done(c).slice(-8);
  const open = no => pendingReq(S, c.id, no) ? toast("이 회차는 이미 승인을 기다리는 요청이 있습니다") : setModal({ kind: "attReq", c, no });
  // 담당 강사에게만 회차 열 전체를 누를 수 있게 한다 (머리 칸은 키보드로도 연다)
  const colProps = (s, head) => !canReq ? {} : {
    className: hov === s.no ? "hov" : undefined,
    title: `${s.no}회차 ${s.date} 출결 수정 요청${pendingReq(S, c.id, s.no) ? " (승인 대기 중)" : ""}`,
    "data-col": s.no, onClick: () => open(s.no), onMouseEnter: () => setHov(s.no), onMouseLeave: () => setHov(null),
    ...(head && { tabIndex: 0, role: "button", onKeyDown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(s.no); } } }),
  };
  return <>
    <div className="scroll"><table className="att"><tbody>
      <tr><th>학생</th><th>수강</th>
        {cols.map(s => { const p = colProps(s, true); return <th key={s.no} {...p} className={`num ${p.className || ""}`}>
          <span className={`hcol ${pendingReq(S, c.id, s.no) ? "pend" : ""}`}>{s.no}<small>{s.date}</small></span></th>; })}
        <th>연속 결석</th></tr>
      {c.students.map(st => {
        const run = absentRun(c, st);
        return <tr key={st}><td>{st}</td><td><Tag>{accountOf(S, st)?.where || ""}</Tag></td>
          {cols.map(s => <td key={s.no} {...colProps(s, false)}><AttCell S={S} c={c} s={s} st={st} /></td>)}
          <td>{run > 0 && <Tag kind="red">{run}회</Tag>}</td></tr>;
      })}
    </tbody></table></div>
    <p className="meta">O 출석 · L 지각 · R 공결 · X 결석{canReq && " · 회차 열을 누르면 그 수업의 출결 수정 요청을 지점 관리자에게 보냅니다 · 점선은 승인 대기"}</p>
    {canReq && <RequestList list={S.requests.filter(r => r.classId === c.id && r.by === u.name)} manage={false} />}
  </>;
}

function AttCell({ S, c, s, st }) {
  const v = s.att[st];
  if (!v) return <span className="meta">-</span>;
  const m = ATT_MARK[v], ch = pendingReq(S, c.id, s.no)?.changes.find(x => x.student === st);
  return <span className={`mk ${m} ${ch ? "pend" : ""}`} title={`${s.no}회차 ${v}${ch ? ` · ${ch.to}(으)로 수정 요청 중` : ""}`}>{m}</span>;
}
