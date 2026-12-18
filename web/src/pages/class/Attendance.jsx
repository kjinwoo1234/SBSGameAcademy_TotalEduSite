import { useState } from "react";
import { absentStreak, findAccount, ATT_MARK, pendingRequest } from "../../data.js";
import { Tag } from "../../ui.jsx";
import { done } from "./classHelpers.js";
import { RequestList } from "../../components/RequestLists.jsx";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";
import { useModal } from "../../state/modal.jsx";

const ATT_COLS = 8;

export function Attendance({ course, canReq }) {
  const { db, me } = useData();
  const { toast } = useToast();
  const { setModal } = useModal();
  const [hov, setHov] = useState(null);
  const cols = done(course).slice(-ATT_COLS);
  const open = no => pendingRequest(db, course.id, no) ? toast("이 회차는 이미 승인을 기다리는 요청이 있습니다") : setModal({ kind: "attReq", course, no });
  const colProps = (session, head) => !canReq ? {} : {
    className: hov === session.no ? "hov" : undefined,
    title: `${session.no}회차 ${session.date} 출결 수정 요청${pendingRequest(db, course.id, session.no) ? " (승인 대기 중)" : ""}`,
    "data-col": session.no, onClick: () => open(session.no), onMouseEnter: () => setHov(session.no), onMouseLeave: () => setHov(null),
    ...(head && { tabIndex: 0, role: "button", onKeyDown: e => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(session.no); } } }),
  };
  return (
    <>
      <div className="scroll"><table className="att"><tbody>
        <tr><th>학생</th><th>수강</th>
          {cols.map(session => { const props = colProps(session, true); return (
            <th key={session.no} {...props} className={`num ${props.className || ""}`}>
              <span className={`hcol ${pendingRequest(db, course.id, session.no) ? "pend" : ""}`}>{session.no}<small>{session.date}</small></span></th>
          ); })}
          <th>연속 결석</th></tr>
        {course.students.map(student => {
          const run = absentStreak(course, student);
          return (
            <tr key={student}><td>{student}</td><td>{findAccount(db, student)?.where && <Tag>{findAccount(db, student).where}</Tag>}</td>
              {cols.map(session => <td key={session.no} {...colProps(session, false)}><AttCell db={db} course={course} s={session} student={student} /></td>)}
              <td>{run > 0 && <Tag kind="red">{run}회</Tag>}</td></tr>
          );
        })}
      </tbody></table></div>
      <p className="meta">O 출석 · L 지각 · E 조퇴 · R 공결 · X 결석{canReq && " · 회차 열을 누르면 그 수업의 출결 수정 요청을 지점 관리자에게 보냅니다 · 점선은 승인 대기"}</p>
      {canReq && <RequestList list={db.requests.filter(r => r.classId === course.id && r.by === me.name)} manage={false} />}
    </>
  );
}

function AttCell({ db, course, s: session, student }) {
  const state = session.att[student];
  if (!state) return <span className="meta">-</span>;
  const mark = ATT_MARK[state], change = pendingRequest(db, course.id, session.no)?.changes.find(entry => entry.student === student);
  return <span className={`mk ${mark} ${change ? "pend" : ""}`} title={`${session.no}회차 ${state}${change ? ` · ${change.to}(으)로 수정 요청 중` : ""}`}>{mark}</span>;
}
