import { Tag } from "../../ui.jsx";
import { useData } from "../../state/data.jsx";

export function Curriculum({ course, canReq }) {
  const { refresh } = useData();
  const edit = (session, topic) => { session.topic = topic; refresh(); };
  return (
    <div className="scroll"><table><tbody>
      <tr><th>회차</th><th>날짜</th><th>주제</th><th>상태</th></tr>
      {course.sessions.map(session => (
        <tr key={session.no}><td className="num">{session.no}</td><td className="num">{session.date}</td>
          <td>{canReq ? <input className="cell-input" value={session.topic} placeholder="주제를 적어 주세요" aria-label={`${session.no}회차 주제`} onChange={e => edit(session, e.target.value)} /> : session.topic}</td>
          <td><Tag kind={session.status === "완료" ? "ok" : session.status === "수업 중" ? "red" : ""}>{session.status}</Tag></td></tr>
      ))}
    </tbody></table></div>
  );
}
