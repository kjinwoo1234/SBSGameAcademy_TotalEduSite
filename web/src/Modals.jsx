import { useEffect, useRef, useState } from "react";
import { ATT_OPTS, WEEK, daysLabel, hm, iso, lenText, mmdd, openFrom, parseHm, today } from "./data.js";
import { SM_SELECT, Tag, useApp } from "./ui.jsx";

export default function ModalHost({ modal }) {
  const { setModal } = useApp();
  if (!modal) return null;
  const close = () => setModal(null);
  const Body = { break: BreakModal, attReq: AttReqModal, create: CreateModal }[modal.kind];
  return <div className="modal on" onClick={e => { if (e.target === e.currentTarget) close(); }}><Body {...modal} close={close} /></div>;
}

// 쉬는 시간: 시간을 고르면 녹화를 멈추고, 시간이 끝나면 저절로 다시 녹화한다 (재개를 잊는 실수 방지)
function BreakModal({ close }) {
  const { setLive, toast } = useApp();
  const take = min => { close(); setLive(l => ({ ...l, state: "break", breakLeft: min * 60 })); toast(`${min}분 쉬는 시간을 시작했습니다`); };
  return <div className="mbox" role="dialog" aria-modal="true" aria-labelledby="mt"><h3 id="mt">몇 분 쉴까요?</h3>
    <p className="meta" style={{ margin: 0 }}>쉬는 동안 녹화를 멈추고, 시간이 끝나면 녹화를 저절로 다시 시작합니다. 먼저 돌아오면 [지금 재개]를 누르세요.</p>
    <div className="row">{[5, 10, 15, 20].map(m => <button key={m} className="btn" onClick={() => take(m)}><span className="num">{m}</span>분</button>)}</div>
    <div className="row" style={{ justifyContent: "flex-end" }}><button className="btn" onClick={close}>취소</button></div>
  </div>;
}

// 한 회차의 출결 수정 요청: 바꿀 학생만 고쳐 한 번에 보낸다
function AttReqModal({ c, no, close }) {
  const { S, u, commit, toast } = useApp();
  const s = c.sessions[no - 1], now = st => s.att[st] || "결석";
  const [to, setTo] = useState(() => c.students.map(now));
  const send = e => {
    e.preventDefault();
    const changes = c.students.map((st, i) => ({ student: st, from: now(st), to: to[i] })).filter(x => x.from !== x.to);
    if (!changes.length) { toast("바뀐 출결이 없습니다"); return; }
    S.requests.unshift({ classId: c.id, no, changes, reason: new FormData(e.target).get("why").trim(), by: u.name, status: "대기", date: today() });
    close(); commit(); toast(`${no}회차 ${changes.length}명 수정 요청을 보냈습니다`);
  };
  return <form className="mbox wide" role="dialog" aria-modal="true" aria-labelledby="mt" onSubmit={send}>
    <h3 id="mt">{no}회차 출결 수정 요청 <span className="meta">{s.date} · {s.topic}</span></h3>
    <p className="meta" style={{ margin: 0 }}>바꿀 학생만 고치고 보내세요. 지점 관리자가 승인하면 한꺼번에 바뀝니다.</p>
    <div className="scroll"><table><tbody>
      <tr><th>학생</th><th>지금</th><th>바꿀 상태</th></tr>
      {c.students.map((st, i) => { const v = now(st); return <tr key={st}><td>{st}</td><td><Tag kind={v === "결석" ? "red" : v === "출석" ? "ok" : ""}>{v}</Tag></td>
        <td><select aria-label={`${st} 바꿀 상태`} style={SM_SELECT} value={to[i]} onChange={e => setTo(to.map((x, j) => j === i ? e.target.value : x))}>
          {ATT_OPTS.map(o => <option key={o}>{o}</option>)}</select></td></tr>; })}
    </tbody></table></div>
    <label>사유<input name="why" placeholder="예: 원격 접속 오류로 결석 처리된 학생 정정" required /></label>
    <div className="row" style={{ justifyContent: "flex-end" }}><button type="button" className="btn" onClick={close}>취소</button><button className="btn pri">요청 보내기</button></div>
  </form>;
}

// ---------- 수업 개설: 강사는 개설 요청, 지점 관리자는 바로 개설 ----------
function CreateModal({ close }) {
  const { S, u, commit, toast, setUi } = useApp();
  const isTeacher = u.role === "teacher";
  const [times, setTimes] = useState({ s: "14:00", e: "17:00" });
  const [picked, setPicked] = useState(() => new Set());
  const s = parseHm(times.s), e = parseHm(times.e), timeOk = e > s;  // NaN이면 false
  const create = ev => {
    ev.preventDefault();
    if (!picked.size) { toast("달력에서 수업 날짜를 골라 주세요"); return; }
    if (!timeOk) { toast("수업 시간을 확인해 주세요"); return; }
    const f = new FormData(ev.target);
    const req = { name: f.get("name").trim(), time: `${hm(s)}–${hm(e)}`, dates: [...picked].sort() };
    if (isTeacher) {
      S.classRequests.unshift({ ...req, teacher: u.name, status: "대기", date: today() });
      close(); commit(); toast("지점 관리자에게 개설 요청을 보냈습니다"); return;
    }
    const c = openFrom(S, { ...req, teacher: f.get("teacher") });
    close(); setUi({ classId: c.id, page: "커리큘럼" }); commit(); toast(`${c.name} 수업을 개설했습니다`);
  };
  const label = { fontSize: 14, fontWeight: 500, marginBottom: 4 };
  return <form className="mbox wide" role="dialog" aria-modal="true" aria-labelledby="mt" onSubmit={create}>
    <h3 id="mt">{isTeacher ? "수업 개설 요청" : "수업 개설"}</h3>
    {isTeacher && <p className="meta" style={{ margin: 0 }}>지점 관리자가 승인하면 수업이 열립니다.</p>}
    <label>과정명<input name="name" placeholder="예: 언리얼 클라이언트 4기" required autoFocus /></label>
    {!isTeacher && <label>강사<select name="teacher"><option value="">나중에 지정</option>
      {S.accounts.filter(a => a.role === "teacher").map(t => <option key={t.id}>{t.name}</option>)}</select></label>}
    <div><div style={label}>수업 시간</div><div className="calbox"><div className="row">
      <Combo label="시작" text={times.s} setText={t => setTimes({ ...times, s: t })} /><span className="meta">부터</span>
      <Combo label="종료" text={times.e} setText={t => setTimes({ ...times, e: t })} /><span className="meta">까지</span>
      <span className={`tag ${timeOk ? "t-ok" : "t-red"} num`}>{lenText(e - s)}</span>
    </div></div></div>
    <div><div style={label}>수업 날짜</div><Calendar picked={picked} setPicked={setPicked} /></div>
    <div className="row" style={{ justifyContent: "flex-end" }}><button type="button" className="btn" onClick={close}>취소</button><button className="btn pri">{isTeacher ? "요청 보내기" : "개설"}</button></div>
  </form>;
}

// 수업 시간 한 칸: 19:10처럼 직접 적거나, ▾ 목록에서 정각을 고른다
function Combo({ label, text, setText }) {
  const [open, setOpen] = useState(false);
  const box = useRef(), list = useRef();
  const v = parseHm(text);
  const cur = Number.isNaN(v) ? 9 * 60 : Math.floor(v / 60) * 60;  // 지금 값과 가장 가까운 정각
  useEffect(() => {
    if (!open) return;
    list.current.querySelector(".on")?.scrollIntoView({ block: "center" });
    const away = e => { if (!box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("click", away);
    return () => document.removeEventListener("click", away);
  }, [open]);
  return <span className="combo" ref={box}>
    <input value={text} inputMode="numeric" aria-label={`${label} 시간`} autoComplete="off"
      onChange={e => setText(e.target.value)} onBlur={() => { if (!Number.isNaN(v)) setText(hm(v)); }} />
    <button type="button" className="cbtn" aria-label={`${label} 시간 목록`} aria-expanded={open} onClick={() => setOpen(!open)}>▾</button>
    <div className="clist" role="listbox" hidden={!open} ref={list}>{Array.from({ length: 24 }, (_, h) => (
      <button key={h} type="button" role="option" className={h * 60 === cur ? "on" : ""} onClick={() => { setText(hm(h * 60)); setOpen(false); }}>{hm(h * 60)}</button>
    ))}</div>
  </span>;
}

// 수업 날짜는 달력에서 하루씩 골라 정한다. picked = Set<"YYYY-MM-DD">
function Calendar({ picked, setPicked }) {
  const [ym, setYm] = useState(() => { const n = new Date(); return { y: n.getFullYear(), m: n.getMonth() }; });
  const move = n => { const d = new Date(ym.y, ym.m + n, 1); setYm({ y: d.getFullYear(), m: d.getMonth() }); };
  const toggle = k => { const p = new Set(picked); p.has(k) ? p.delete(k) : p.add(k); setPicked(p); };
  const first = new Date(ym.y, ym.m, 1), last = new Date(ym.y, ym.m + 1, 0).getDate(), todayIso = iso(new Date());
  const sorted = [...picked].sort();
  return <div className="calbox">
    <div className="row sp"><button type="button" className="btn sm" onClick={() => move(-1)} aria-label="이전 달">‹</button><b>{ym.y}년 {ym.m + 1}월</b>
      <button type="button" className="btn sm" onClick={() => move(1)} aria-label="다음 달">›</button></div>
    <div className="cal">
      {WEEK.map(w => <span key={w} className="cw">{w}</span>)}
      {Array.from({ length: first.getDay() }, (_, i) => <span key={"b" + i} />)}
      {Array.from({ length: last }, (_, i) => {
        const d = i + 1, k = iso(new Date(ym.y, ym.m, d)), on = picked.has(k);
        return <button key={k} type="button" className={`cday ${on ? "on" : ""} ${k === todayIso ? "today" : ""}`} aria-pressed={on} aria-label={`${ym.m + 1}월 ${d}일`} onClick={() => toggle(k)}>{d}</button>;
      })}
    </div>
    <div className="meta">고른 수업 날짜 <b className="num" style={{ color: "var(--ink)" }}>{picked.size}</b>회
      {picked.size ? ` · ${daysLabel(sorted, "")} · ${mmdd(sorted[0])}부터` : " · 날짜를 눌러 고르고, 다시 누르면 뺍니다"}</div>
  </div>;
}
