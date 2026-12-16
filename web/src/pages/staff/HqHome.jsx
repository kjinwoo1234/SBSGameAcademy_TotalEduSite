import { attendanceRate, pad2, percentText } from "../../data.js";
import { Kpi, Tag } from "../../ui.jsx";
import { useData } from "../../state/data.jsx";

const BRANCH_TOTAL = 16, LIVE_BRANCHES = 1;
const COLS = ["지점", "운영 반", "평균 출석률", "미답변 질문", "녹화 누락"];

export function HqHome() {
  const { db } = useData();
  const unanswered = db.classes.reduce((sum, course) => sum + course.questions.filter(question => !question.answer).length, 0);
  const missingRec = db.classes.reduce((sum, course) => sum + course.sessions.filter(session => session.rec === "녹화 없음").length, 0);
  const rates = db.classes.map(attendanceRate).filter(value => value != null);
  const rate = rates.length ? Math.round(rates.reduce((a, b) => a + b, 0) / rates.length) : null;
  return (
    <>
      <h2>전 지점 현황</h2><p className="lead">{BRANCH_TOTAL}개 지점을 같은 기준으로 봅니다. 지금은 시범 지점만 운영 중입니다.</p>
      <div className="kpis">
        <Kpi label="운영 지점" value={LIVE_BRANCHES} sub={`/ ${BRANCH_TOTAL}`} /><Kpi label="평균 출석률" value={percentText(rate)} />
        <Kpi label="미답변 질문" value={unanswered} sub="건" alert={unanswered > 0} /><Kpi label="녹화 누락" value={missingRec} sub="회차" alert={missingRec > 0} />
      </div>
      <div className="card"><div className="scroll"><table><tbody>
        <tr>{COLS.map(col => <th key={col}>{col}</th>)}</tr>
        <tr><td><b>시범 지점</b> <Tag kind="ok">운영 중</Tag></td><td className="num">{db.classes.length}</td><td className="num">{percentText(rate)}</td><td className="num">{unanswered}</td>
          <td>{missingRec ? <Tag kind="red">{missingRec}건</Tag> : "0"}</td></tr>
        {Array.from({ length: BRANCH_TOTAL - LIVE_BRANCHES }, (_, i) => <tr key={i}><td>지점 {pad2(LIVE_BRANCHES + i + 1)}</td><td colSpan={COLS.length - 1} className="meta">도입 전</td></tr>)}
      </tbody></table></div></div>
    </>
  );
}
