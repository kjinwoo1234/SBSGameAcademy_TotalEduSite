import { useRef } from "react";
import { api } from "../../api.js";
import { MAX_TOPIC_LENGTH } from "../../data.js";
import { Tag } from "../../ui.jsx";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

export function Curriculum({ course, canReq }) {
  const { refresh } = useData();
  const { toast } = useToast();
  const before = useRef("");
  const edit = (session, topic) => { session.topic = topic; refresh(); };
  const save = async session => {
    const prev = before.current;
    if (session.topic === prev || !course.lessonId) return;
    try {
      const res = await api("topics", { lesson: course.lessonId, date: session.iso, topic: session.topic });
      edit(session, res.topic);
      toast(`${session.no}회차 주제를 저장했습니다`);
    } catch (e) {
      edit(session, prev);
      toast(e.message);
    }
  };
  const field = session => (
    <input className="cell-input" value={session.topic} maxLength={MAX_TOPIC_LENGTH} placeholder="주제를 적어 주세요" aria-label={`${session.no}회차 주제`}
      onFocus={() => { before.current = session.topic; }} onChange={e => edit(session, e.target.value)} onBlur={() => save(session)}
      onKeyDown={e => { if (e.key === "Enter") e.currentTarget.blur(); }} />
  );
  return (
    <div className="scroll"><table><tbody>
      <tr><th>회차</th><th>날짜</th><th>주제</th><th>상태</th></tr>
      {course.sessions.map(session => (
        <tr key={session.no}><td className="num">{session.no}</td><td className="num">{session.date}</td>
          <td>{canReq ? field(session) : session.topic}</td>
          <td><Tag kind={session.status === "완료" ? "ok" : session.status === "수업 중" ? "red" : ""}>{session.status}</Tag></td></tr>
      ))}
    </tbody></table></div>
  );
}
