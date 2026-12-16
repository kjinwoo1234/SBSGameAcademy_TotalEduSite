import { findCourse, daysLabel, isoDateLabel, openCourseFrom } from "../data.js";
import { Empty, Tag } from "../ui.jsx";
import { useData } from "../state/data.jsx";
import { useToast } from "../state/toast.jsx";

const statusTag = session => <Tag kind={session === "승인" ? "ok" : session === "반려" ? "red" : "amb"}>{session}</Tag>;

export function RequestList({ list, manage }) {
  const { db, refresh } = useData();
  const { toast } = useToast();
  const decide = (req, ok) => {
    req.status = ok ? "승인" : "반려";
    if (ok) { const session = findCourse(db, req.classId).sessions[req.no - 1]; req.changes.forEach(change => session.att[change.student] = change.to); }
    refresh(); toast(`${req.no}회차 요청을 ${req.status}했습니다`);
  };
  const head = manage ? <h3>출결 수정 요청</h3> : <h3 className="gap-t">내 수정 요청</h3>;
  if (!list.length) return <>{head}<Empty>{manage ? "처리할 요청이 없습니다" : "보낸 요청이 없습니다"}</Empty></>;
  return (
    <>{head}<ul className="list">{list.map(req => {
      const course = findCourse(db, req.classId);
      return (
        <li key={db.requests.indexOf(req)} className="at-top"><div>
          <b>{req.no}회차</b> <span className="meta">{course?.sessions[req.no - 1].date} 수업{manage && ` · ${course?.name || ""}`}</span>
          <div className="row req-changes">{req.changes.map(change => <span key={change.student}>{change.student} <Tag>{change.from}</Tag> → <Tag kind="ok">{change.to}</Tag></span>)}</div>
          <div className="meta">{req.reason} · {req.by} · {req.date} 요청</div></div>
        {manage && req.status === "대기"
          ? <div className="row"><button className="btn sm" onClick={() => decide(req, false)}>반려</button><button className="btn sm pri" onClick={() => decide(req, true)}>승인</button></div>
          : statusTag(req.status)}</li>
      );
    })}</ul></>
  );
}

export function ClassReqList({ list, manage }) {
  const { db, refresh } = useData();
  const { toast } = useToast();
  const decide = (req, ok) => { req.status = ok ? "승인" : "반려"; if (ok) openCourseFrom(db, req); refresh(); toast(`${req.name} 개설 요청을 ${req.status}했습니다`); };
  const head = manage ? <h3>수업 개설 요청</h3> : <h3>내 개설 요청</h3>;
  if (!list.length) return manage ? <>{head}<Empty>처리할 개설 요청이 없습니다</Empty></> : null;
  return (
    <div className="card gap-b">{head}<ul className="list">{list.map(req => (
      <li key={db.classRequests.indexOf(req)} className="at-top"><div>
        <b>{req.name}</b> <span className="meta">{req.teacher} · {daysLabel(req.dates, req.time)}</span>
        <div className="meta">{req.dates.length}회 · {isoDateLabel(req.dates[0])} ~ {isoDateLabel(req.dates.at(-1))} · {req.date} 요청</div></div>
      {manage && req.status === "대기"
        ? <div className="row"><button className="btn sm" onClick={() => decide(req, false)}>반려</button><button className="btn sm pri" onClick={() => decide(req, true)}>승인</button></div>
        : statusTag(req.status)}</li>
    ))}</ul></div>
  );
}
