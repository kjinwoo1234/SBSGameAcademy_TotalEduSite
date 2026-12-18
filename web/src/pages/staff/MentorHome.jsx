import { CARE, careStatus } from "../../data.js";
import { Empty, Kpi, Tag } from "../../ui.jsx";
import { useData } from "../../state/data.jsx";

const LEVEL_TAG = { "관리 필요": "red", 주의: "amb", 정상: "ok" };

export function MentorHome() {
  const { db } = useData();
  const now = new Date();
  const rows = db.classes.flatMap(course => course.students.map(name => ({ course, name, ...careStatus({ course, name, lastLog: null, now }) })));
  const flagged = rows.filter(row => row.level !== "정상");
  const needCount = rows.filter(row => row.level === "관리 필요").length;
  return (
    <>
      <h2>먼저 연락할 학생</h2>
      <p className="lead">관리 필요는 연속 결석 {CARE.NEED_STREAK}회 이상, 출석률 {CARE.NEED_RATE}% 미만({CARE.RATE_MIN_RECORDS}회차 이상 기록 시), 과제 미제출 {CARE.NEED_MISSING}건 이상입니다. 주의는 결석이나 미제출 1건, 또는 관리 기록이 {CARE.LOG_STALE_DAYS}일 이상 없는 학생입니다.</p>
      <div className="kpis"><Kpi label="관리 필요" value={needCount} sub="명" alert={needCount > 0} /><Kpi label="주의" value={flagged.length - needCount} sub="명" /><Kpi label="담당 학생" value={rows.length} sub="명" /></div>
      <div className="card">{flagged.length ? <div className="scroll"><table><tbody>
        <tr><th>학생</th><th>반</th><th>상태</th><th>사유</th></tr>
        {flagged.map(row => (
          <tr key={row.course.id + row.name}><td><b>{row.name}</b></td><td className="meta">{row.course.name}</td>
            <td><Tag kind={LEVEL_TAG[row.level]}>{row.level}</Tag></td><td>{row.reasons.join(", ")}</td></tr>
        ))}
      </tbody></table></div> : <Empty>지금 연락할 학생이 없습니다</Empty>}</div>
      <div className="card"><h3>담당 학생 전체</h3><ul className="list">
        {rows.map(row => <li key={row.course.id + row.name}><span>{row.name} <span className="meta">{row.course.name}</span></span><Tag kind={LEVEL_TAG[row.level]}>{row.level}</Tag></li>)}
      </ul></div>
    </>
  );
}
