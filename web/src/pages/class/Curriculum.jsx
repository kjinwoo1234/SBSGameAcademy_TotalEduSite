import { Tag } from "../../ui.jsx";

export function Curriculum({ course }) {
  return (
    <div className="scroll"><table><tbody>
      <tr><th>회차</th><th>날짜</th><th>주제</th><th>상태</th></tr>
      {course.sessions.map(session => (
        <tr key={session.no}><td className="num">{session.no}</td><td className="num">{session.date}</td><td>{session.topic}</td>
          <td><Tag kind={session.status === "완료" ? "ok" : session.status === "수업 중" ? "red" : ""}>{session.status}</Tag></td></tr>
      ))}
    </tbody></table></div>
  );
}
