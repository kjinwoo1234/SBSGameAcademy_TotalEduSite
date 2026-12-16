import { useState } from "react";
import { ATT_OPTS, today } from "../data.js";
import { Tag } from "../ui.jsx";
import { useData } from "../state/data.jsx";
import { useToast } from "../state/toast.jsx";

export function AttReqModal({ course, no, close }) {
  const { db, me, refresh } = useData();
  const { toast } = useToast();
  const session = course.sessions[no - 1], now = student => session.att[student] || "결석";
  const [newStates, setTo] = useState(() => course.students.map(now));
  const send = e => {
    e.preventDefault();
    const changes = course.students.map((student, i) => ({ student: student, from: now(student), to: newStates[i] })).filter(change => change.from !== change.to);
    if (!changes.length) { toast("바뀐 출결이 없습니다"); return; }
    db.requests.unshift({ classId: course.id, no, changes, reason: new FormData(e.target).get("why").trim(), by: me.name, status: "대기", date: today() });
    close(); refresh(); toast(`${no}회차 ${changes.length}명 수정 요청을 보냈습니다`);
  };
  return (
    <form className="mbox wide" role="dialog" aria-modal="true" aria-labelledby="mt" onSubmit={send}>
      <h3 id="mt">{no}회차 출결 수정 요청 <span className="meta">{session.date} · {session.topic}</span></h3>
      <p className="meta flush">바꿀 학생만 고치고 보내세요. 지점 관리자가 승인하면 한꺼번에 바뀝니다.</p>
      <div className="scroll"><table><tbody>
        <tr><th>학생</th><th>지금</th><th>바꿀 상태</th></tr>
        {course.students.map((student, i) => { const current = now(student); return (
          <tr key={student}><td>{student}</td><td><Tag kind={current === "결석" ? "red" : current === "출석" ? "ok" : ""}>{current}</Tag></td>
            <td><select aria-label={`${student} 바꿀 상태`} className="sm-select" value={newStates[i]} onChange={e => setTo(newStates.map((change, j) => j === i ? e.target.value : change))}>
              {ATT_OPTS.map(option => <option key={option}>{option}</option>)}</select></td></tr>
        ); })}
      </tbody></table></div>
      <label>사유<input name="why" placeholder="예: 원격 접속 오류로 결석 처리된 학생 정정" required /></label>
      <div className="row end"><button type="button" className="btn" onClick={close}>취소</button><button className="btn pri">요청 보내기</button></div>
    </form>
  );
}
