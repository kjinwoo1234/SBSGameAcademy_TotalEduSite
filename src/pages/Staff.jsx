import { useState } from "react";
import { ROLE_NAME, absentRun, attRate, cls, daysLabel, doneCount, missing, mmdd, openFrom, pct } from "../data.js";
import { Bar, Empty, Kpi, SM_SELECT, Tag, useApp } from "../ui.jsx";

const statusTag = s => <Tag kind={s === "승인" ? "ok" : s === "반려" ? "red" : "amb"}>{s}</Tag>;

// ---------- 멘토 ----------
export function MentorHome() {
  const { S, toast } = useApp();
  const rows = S.classes.flatMap(c => c.students.map(name => ({ c, name, ab: absentRun(c, name), mi: missing(c, name) })));
  const flagged = rows.filter(r => r.ab >= 2 || r.mi >= 2);
  return <>
    <h2>먼저 연락할 학생</h2><p className="lead">연속 결석 2회 이상이거나 과제 미제출 2건 이상인 학생입니다.</p>
    <div className="kpis"><Kpi label="연락 필요" value={flagged.length} sub="명" alert={flagged.length > 0} /><Kpi label="담당 학생" value={rows.length} sub="명" /></div>
    <div className="card">{flagged.length ? <div className="scroll"><table><tbody>
      <tr><th>학생</th><th>반</th><th>사유</th><th></th></tr>
      {flagged.map(r => <tr key={r.c.id + r.name}><td><b>{r.name}</b></td><td className="meta">{r.c.name}</td>
        <td>{r.ab >= 2 && <Tag kind="red">연속 결석 {r.ab}회</Tag>} {r.mi >= 2 && <Tag kind="amb">과제 미제출 {r.mi}건</Tag>}</td>
        <td><button className="btn sm" onClick={() => toast("관리 일지 작성 (가짜)")}>관리 일지</button></td></tr>)}
    </tbody></table></div> : <Empty>지금 연락할 학생이 없습니다</Empty>}</div>
    <div className="card"><h3>담당 학생 전체</h3><ul className="list">
      {rows.map(r => <li key={r.c.id + r.name}><span>{r.name} <span className="meta">{r.c.name}</span></span>{r.ab || r.mi ? <Tag kind="amb">확인 필요</Tag> : <Tag kind="ok">양호</Tag>}</li>)}
    </ul></div>
  </>;
}

// ---------- 지점 관리자: 반 관리, 학생 등록 ----------
export function BranchClasses() {
  const { S, commit, toast, openClass, setModal } = useApp();
  const teachers = S.accounts.filter(a => a.role === "teacher"), students = S.accounts.filter(a => a.role === "student");
  const waiting = S.requests.filter(r => r.status === "대기");
  const setTeacher = (c, name) => { c.teacher = name; commit(); toast(name ? `강사를 ${name}(으)로 지정했습니다` : "강사 지정을 풀었습니다"); };
  return <>
    <div className="row sp"><h2 style={{ margin: 0 }}>반 관리</h2><button className="btn pri" onClick={() => setModal({ kind: "create" })}>수업 개설</button></div>
    <p className="lead">시범 지점의 반과 수강생을 관리합니다.</p>
    <div className="kpis">
      <Kpi label="운영 반" value={S.classes.length} sub="개" /><Kpi label="학생" value={students.length} sub="명" /><Kpi label="강사" value={teachers.length} sub="명" />
      <Kpi label="출결 수정 요청" value={waiting.length} sub="건 대기" alert={waiting.length > 0} />
    </div>
    <div className="card" style={{ marginBottom: 16 }}><RequestList list={waiting} manage /></div>
    <ClassReqList list={S.classRequests.filter(r => r.status === "대기")} manage />
    <div className="card"><div className="scroll"><table><tbody>
      <tr><th>반</th><th>강사</th><th>수강생</th><th>출석률</th><th>진도</th><th>학생 추가</th></tr>
      {S.classes.map(c => <tr key={c.id}>
        <td><a onClick={() => openClass(c.id)}><b>{c.name}</b></a></td>
        <td><select aria-label="강사 지정" style={SM_SELECT} value={c.teacher || ""} onChange={e => setTeacher(c, e.target.value)}>
          <option value="">미정</option>{teachers.map(t => <option key={t.id}>{t.name}</option>)}</select></td>
        <td className="num">{c.students.length}</td><td className="num">{pct(attRate(c))}</td>
        <td><Bar p={doneCount(c) / c.total * 100} /><span className="meta num">{doneCount(c)}/{c.total}</span></td>
        <td><Enroll c={c} students={students} /></td>
      </tr>)}
    </tbody></table></div></div>
  </>;
}

function Enroll({ c, students }) {
  const { commit, toast } = useApp();
  const [name, setName] = useState("");
  const add = () => { if (!name) return; c.students.push(name); setName(""); commit(); toast(`${name} 학생을 추가했습니다`); };
  return <div className="row">
    <select style={SM_SELECT} value={name} onChange={e => setName(e.target.value)}><option value="">학생 선택</option>
      {students.filter(s => !c.students.includes(s.name)).map(s => <option key={s.id}>{s.name}</option>)}</select>
    <button className="btn sm" onClick={add}>추가</button>
  </div>;
}

export function BranchAccounts() {
  const { S, commit, toast } = useApp();
  const register = e => {
    e.preventDefault();
    const f = new FormData(e.target), name = f.get("name").trim(), role = f.get("role"), cid = f.get("cls");
    if (S.accounts.some(a => a.name === name)) { toast("같은 이름이 이미 있습니다"); return; }
    const id = role + (S.accounts.filter(a => a.role === role).length + 1);
    S.accounts.push({ id, name, role, where: f.get("where"), made: true });
    if (role === "student" && cid) cls(S, cid).students.push(name);
    e.target.reset(); commit(); toast(`${name} 계정을 만들었습니다. 아이디: ${id}`);
  };
  return <>
    <h2>계정</h2><p className="lead">등록하면 로그인 아이디가 만들어집니다. 다른 지점 계정은 보이지 않습니다.</p>
    <div className="card"><h3>계정 등록</h3>
      <form className="row" onSubmit={register}>
        <input name="name" placeholder="이름" required />
        <select name="role"><option value="student">학생</option><option value="teacher">강사</option><option value="mentor">멘토</option></select>
        <select name="where"><option>대면</option><option>원격</option></select>
        <select name="cls"><option value="">반 (학생만)</option>{S.classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
        <button className="btn pri">등록</button>
      </form></div>
    <div className="card"><div className="scroll"><table><tbody>
      <tr><th>이름</th><th>역할</th><th>아이디</th><th>수강 반</th></tr>
      {S.accounts.filter(a => a.role !== "hq").map(a => <tr key={a.id}><td><b>{a.name}</b></td><td><Tag kind={a.role === "student" ? "ok" : ""}>{ROLE_NAME[a.role]}</Tag></td>
        <td className="num">{a.id}</td><td className="meta">{S.classes.filter(c => c.students.includes(a.name)).map(c => c.name).join(", ")}</td></tr>)}
    </tbody></table></div></div>
  </>;
}

// ---------- 출결 수정 요청: 강사가 회차(수업 날짜)별로 한 번에 보내고 지점 관리자가 승인·반려 ----------
// 요청 하나 = 한 회차의 여러 학생 변경 { classId, no, changes: [{ student, from, to }], reason, by, status, date }
// manage: 지점 관리자 화면이면 승인·반려 버튼을 보여 준다
export function RequestList({ list, manage }) {
  const { S, commit, toast } = useApp();
  const decide = (r, ok) => {
    r.status = ok ? "승인" : "반려";
    if (ok) { const s = cls(S, r.classId).sessions[r.no - 1]; r.changes.forEach(x => s.att[x.student] = x.to); }
    commit(); toast(`${r.no}회차 요청을 ${r.status}했습니다`);
  };
  const head = manage ? <h3>출결 수정 요청</h3> : <h3 style={{ marginTop: 20 }}>내 수정 요청</h3>;
  if (!list.length) return <>{head}<Empty>{manage ? "처리할 요청이 없습니다" : "보낸 요청이 없습니다"}</Empty></>;
  return <>{head}<ul className="list">{list.map(r => {
    const c = cls(S, r.classId);
    return <li key={S.requests.indexOf(r)} style={{ alignItems: "flex-start" }}><div>
      <b>{r.no}회차</b> <span className="meta">{c?.sessions[r.no - 1].date} 수업{manage && ` · ${c?.name || ""}`}</span>
      <div className="row" style={{ margin: "6px 0" }}>{r.changes.map(x => <span key={x.student}>{x.student} <Tag>{x.from}</Tag> → <Tag kind="ok">{x.to}</Tag></span>)}</div>
      <div className="meta">{r.reason} · {r.by} · {r.date} 요청</div></div>
      {manage && r.status === "대기"
        ? <div className="row"><button className="btn sm" onClick={() => decide(r, false)}>반려</button><button className="btn sm pri" onClick={() => decide(r, true)}>승인</button></div>
        : statusTag(r.status)}</li>;
  })}</ul></>;
}

// ---------- 수업 개설 요청: 강사가 보내고 지점 관리자가 승인하면 수업이 열린다 ----------
export function ClassReqList({ list, manage }) {
  const { S, commit, toast } = useApp();
  const decide = (r, ok) => { r.status = ok ? "승인" : "반려"; if (ok) openFrom(S, r); commit(); toast(`${r.name} 개설 요청을 ${r.status}했습니다`); };
  const head = manage ? <h3>수업 개설 요청</h3> : <h3>내 개설 요청</h3>;
  if (!list.length) return manage ? <>{head}<Empty>처리할 개설 요청이 없습니다</Empty></> : null;
  return <div className="card" style={{ marginBottom: 16 }}>{head}<ul className="list">{list.map(r => (
    <li key={S.classRequests.indexOf(r)} style={{ alignItems: "flex-start" }}><div>
      <b>{r.name}</b> <span className="meta">{r.teacher} · {daysLabel(r.dates, r.time)}</span>
      <div className="meta">{r.dates.length}회 · {mmdd(r.dates[0])} ~ {mmdd(r.dates.at(-1))} · {r.date} 요청</div></div>
      {manage && r.status === "대기"
        ? <div className="row"><button className="btn sm" onClick={() => decide(r, false)}>반려</button><button className="btn sm pri" onClick={() => decide(r, true)}>승인</button></div>
        : statusTag(r.status)}</li>
  ))}</ul></div>;
}

// ---------- 본사 ----------
export function HqHome() {
  const { S } = useApp();
  const unanswered = S.classes.reduce((n, c) => n + c.questions.filter(q => !q.answer).length, 0);
  const missingRec = S.classes.reduce((n, c) => n + c.sessions.filter(s => s.rec === "녹화 없음").length, 0);
  const rates = S.classes.map(attRate).filter(r => r != null);
  const rate = rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : null;
  return <>
    <h2>전 지점 현황</h2><p className="lead">16개 지점을 같은 기준으로 봅니다. 지금은 시범 지점만 운영 중입니다.</p>
    <div className="kpis">
      <Kpi label="운영 지점" value="1" sub="/ 16" /><Kpi label="평균 출석률" value={pct(rate)} />
      <Kpi label="미답변 질문" value={unanswered} sub="건" alert={unanswered > 0} /><Kpi label="녹화 누락" value={missingRec} sub="회차" alert={missingRec > 0} />
    </div>
    <div className="card"><div className="scroll"><table><tbody>
      <tr><th>지점</th><th>운영 반</th><th>평균 출석률</th><th>미답변 질문</th><th>녹화 누락</th></tr>
      <tr><td><b>시범 지점</b> <Tag kind="ok">운영 중</Tag></td><td className="num">{S.classes.length}</td><td className="num">{pct(rate)}</td><td className="num">{unanswered}</td>
        <td>{missingRec ? <Tag kind="red">{missingRec}건</Tag> : "0"}</td></tr>
      {Array.from({ length: 15 }, (_, i) => <tr key={i}><td>지점 {String(i + 2).padStart(2, "0")}</td><td colSpan={4} className="meta">도입 전</td></tr>)}
    </tbody></table></div></div>
  </>;
}
