import { ATT_OPTS, timerText, nextSession, markAtt, teachesCourse } from "../../data.js";
import { Empty, RecTag, Tag } from "../../ui.jsx";
import { Attendance } from "./Attendance.jsx";
import { useData } from "../../state/data.jsx";
import { useLive } from "../../state/live.jsx";
import { useModal } from "../../state/modal.jsx";

export function TeacherClassHome({ course }) {
  const { me } = useData();
  return (
    <>
      <LiveCard course={course} />
      <div className="card"><h3>출결</h3><Attendance course={course} canReq={teachesCourse(me, course)} /></div>
    </>
  );
}

function LiveCard({ course }) {
  const { recording, startClass, endClass, resumeRecording } = useLive();
  const { setModal } = useModal();
  const next = nextSession(course);
  if (!next) return <div className="card"><Empty>모든 회차가 끝났습니다.</Empty></div>;
  const running = next.status === "수업 중";
  return (
    <div className="card">
      <div className="row sp"><div><span className="meta">{next.date} · 수업 시작을 누르면 녹화가 시작되고 출석 체크가 열립니다</span>
        <h3 className="live-title">{next.no}회차 · {next.topic}</h3></div>
      <div className="row"><LiveText running={running} /></div></div>
      <div className="row live-ctrl">
        {running && recording.state === "break"
          ? <button className="btn pri" onClick={resumeRecording}>지금 재개</button>
          : <button className="btn pri" onClick={() => startClass(course)} disabled={running && recording.state === "rec"}>{running ? "녹화 이어가기" : "수업 시작"}</button>}
        <button className="btn" onClick={() => setModal({ kind: "break" })} disabled={!(running && recording.state === "rec")}>쉬는 시간</button>
        <button className="btn rec" onClick={() => endClass(course)} disabled={!running}>수업 종료</button>
      </div>
      {running && <AttendanceForm course={course} next={next} />}
    </div>
  );
}

function LiveText({ running }) {
  const { recording } = useLive();
  if (!running) return <Tag>녹화 전</Tag>;
  if (recording.state === "break") return <span className="tag t-amb">쉬는 시간 · <span className="num">{timerText(Math.max(recording.breakLeft, 0))}</span> 뒤 녹화 자동 재개</span>;
  if (recording.state !== "rec") return <Tag kind="amb">녹화 끊김 · 녹화 이어가기를 누르세요</Tag>;
  return <RecTag>녹화 중 <span className="num">{timerText(recording.sec)}</span></RecTag>;
}

function AttendanceForm({ course, next }) {
  const { refresh } = useData();
  if (!course.students.length) return <div className="att-empty"><Empty>수강생이 없습니다.</Empty></div>;
  const mark = (name, state) => { markAtt(next, [name], state); refresh(); };
  const allPresent = () => { markAtt(next, course.students, "출석"); refresh(); };
  return (
    <>
      <div className="row sp gap-t"><h3 className="flush">출석 체크</h3><button className="btn sm" onClick={allPresent}>전원 출석</button></div>
      <div className="scroll"><table><tbody>
        <tr><th>학생</th><th>상태</th></tr>
        {course.students.map(name => {
          const cur = next.att[name] || "결석";
          return (
            <tr key={name}><td>{name}</td><td><div className="seg">
              {ATT_OPTS.map(option => <button key={option} className={cur === option ? "on" : ""} aria-pressed={cur === option} onClick={() => mark(name, option)}>{option}</button>)}
            </div></td></tr>
          );
        })}
      </tbody></table></div>
    </>
  );
}
