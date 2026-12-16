import { useState } from "react";
import { hourMin, durationText, openCourseFrom, parseHourMin, today } from "../data.js";
import { Combo } from "./TimeCombo.jsx";
import { Calendar } from "./Calendar.jsx";
import { useData } from "../state/data.jsx";
import { useToast } from "../state/toast.jsx";
import { useNav } from "../state/nav.jsx";
import { PageName } from "../pageName.js";

const DEFAULT_TIMES = { start: "14:00", end: "17:00" };

export function CreateModal({ close }) {
  const { db, me, refresh } = useData();
  const { toast } = useToast();
  const { setRoute } = useNav();
  const isTeacher = me.role === "teacher";
  const [times, setTimes] = useState(DEFAULT_TIMES);
  const [picked, setPicked] = useState(() => new Set());
  const start = parseHourMin(times.start), end = parseHourMin(times.end), timeOk = end > start;
  const create = ev => {
    ev.preventDefault();
    if (!picked.size) { toast("달력에서 수업 날짜를 골라 주세요"); return; }
    if (!timeOk) { toast("수업 시간을 확인해 주세요"); return; }
    const form = new FormData(ev.target);
    const req = { name: form.get("name").trim(), time: `${hourMin(start)}–${hourMin(end)}`, dates: [...picked].sort() };
    if (isTeacher) {
      db.classRequests.unshift({ ...req, teacher: me.name, status: "대기", date: today() });
      close(); refresh(); toast("지점 관리자에게 개설 요청을 보냈습니다"); return;
    }
    const course = openCourseFrom(db, { ...req, teacher: form.get("teacher") });
    close(); setRoute({ classId: course.id, page: PageName.CURRICULUM }); refresh(); toast(`${course.name} 수업을 개설했습니다`);
  };
  return (
    <form className="mbox wide" role="dialog" aria-modal="true" aria-labelledby="mt" onSubmit={create}>
      <h3 id="mt">{isTeacher ? "수업 개설 요청" : "수업 개설"}</h3>
      {isTeacher && <p className="meta flush">지점 관리자가 승인하면 수업이 열립니다.</p>}
      <label>과정명<input name="name" placeholder="예: 언리얼 클라이언트 4기" required autoFocus /></label>
      {!isTeacher && <label>강사<select name="teacher"><option value="">나중에 지정</option>
        {db.accounts.filter(a => a.role === "teacher").map(text => <option key={text.id}>{text.name}</option>)}</select></label>}
      <div><div className="field-label">수업 시간</div><div className="calbox"><div className="row">
        <Combo label="시작" text={times.start} setText={text => setTimes({ ...times, start: text })} /><span className="meta">부터</span>
        <Combo label="종료" text={times.end} setText={text => setTimes({ ...times, end: text })} /><span className="meta">까지</span>
        <span className={`tag ${timeOk ? "t-ok" : "t-red"} num`}>{durationText(end - start)}</span>
      </div></div></div>
      <div><div className="field-label">수업 날짜</div><Calendar picked={picked} setPicked={setPicked} /></div>
      <div className="row end"><button type="button" className="btn" onClick={close}>취소</button><button className="btn pri">{isTeacher ? "요청 보내기" : "개설"}</button></div>
    </form>
  );
}
