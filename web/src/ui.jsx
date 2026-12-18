import { isLive, isToday, nextSession } from "./data.js";
import { inLesson, notStarted, runsOn } from "./timetable.js";

export const Tag = ({ kind = "", children }) => <span className={`tag ${kind ? "t-" + kind : ""}`}>{children}</span>;
export const Bar = ({ p }) => <div className="bar"><i style={{ width: p + "%" }} /></div>;
export const Empty = ({ children }) => <div className="empty">{children}</div>;
export const Kpi = ({ label, value, sub = "", alert = false }) => (
  <div className={`kpi ${alert ? "alert" : ""}`}><small>{label}</small><b className="num">{value}</b>{sub ? <em>{sub}</em> : null}</div>
);
export const RecTag = ({ children }) => <span className="tag t-red"><span className="rec-dot" />{children}</span>;

export function ClassStatus({ course }) {
  if (!nextSession(course)) return <Tag>종강</Tag>;
  if (isLive(course)) return <RecTag>수업 중</RecTag>;
  return isToday(course) ? <Tag kind="amb">오늘 수업</Tag> : <Tag kind="ok">진행 중</Tag>;
}

export function LessonStatus({ lesson, now }) {
  if (inLesson(lesson, now)) return <RecTag>수업 중</RecTag>;
  if (runsOn(lesson, now)) return <Tag kind="amb">오늘 수업</Tag>;
  return notStarted(lesson, now) ? <Tag>개강 예정</Tag> : <Tag kind="ok">진행 중</Tag>;
}
