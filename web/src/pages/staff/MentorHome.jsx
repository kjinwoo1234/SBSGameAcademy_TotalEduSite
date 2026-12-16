import { absentStreak, missingCount } from "../../data.js";
import { Empty, Kpi, Tag } from "../../ui.jsx";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

const FLAG_ABSENT_STREAK = 2, FLAG_MISSING = 2;

export function MentorHome() {
  const { db } = useData();
  const { toast } = useToast();
  const rows = db.classes.flatMap(course => course.students.map(name => ({ course, name, absentStreak: absentStreak(course, name), missingCount: missingCount(course, name) })));
  const flagged = rows.filter(row => row.absentStreak >= FLAG_ABSENT_STREAK || row.missingCount >= FLAG_MISSING);
  return (
    <>
      <h2>먼저 연락할 학생</h2><p className="lead">연속 결석 {FLAG_ABSENT_STREAK}회 이상이거나 과제 미제출 {FLAG_MISSING}건 이상인 학생입니다.</p>
      <div className="kpis"><Kpi label="연락 필요" value={flagged.length} sub="명" alert={flagged.length > 0} /><Kpi label="담당 학생" value={rows.length} sub="명" /></div>
      <div className="card">{flagged.length ? <div className="scroll"><table><tbody>
        <tr><th>학생</th><th>반</th><th>사유</th><th></th></tr>
        {flagged.map(row => (
          <tr key={row.course.id + row.name}><td><b>{row.name}</b></td><td className="meta">{row.course.name}</td>
            <td>{row.absentStreak >= FLAG_ABSENT_STREAK && <Tag kind="red">연속 결석 {row.absentStreak}회</Tag>} {row.missingCount >= FLAG_MISSING && <Tag kind="amb">과제 미제출 {row.missingCount}건</Tag>}</td>
            <td><button className="btn sm" onClick={() => toast("관리 일지 작성 (가짜)")}>관리 일지</button></td></tr>
        ))}
      </tbody></table></div> : <Empty>지금 연락할 학생이 없습니다</Empty>}</div>
      <div className="card"><h3>담당 학생 전체</h3><ul className="list">
        {rows.map(row => <li key={row.course.id + row.name}><span>{row.name} <span className="meta">{row.course.name}</span></span>{row.absentStreak || row.missingCount ? <Tag kind="amb">확인 필요</Tag> : <Tag kind="ok">양호</Tag>}</li>)}
      </ul></div>
    </>
  );
}
