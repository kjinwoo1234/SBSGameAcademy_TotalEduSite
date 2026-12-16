import { createContext, useContext } from "react";
import { isLive, isToday, nextSession } from "./data.js";

// 앱 전체 상태 (App이 채운다)
export const AppCtx = createContext(null);
export const useApp = () => useContext(AppCtx);

export const Tag = ({ kind = "", children }) => <span className={`tag ${kind ? "t-" + kind : ""}`}>{children}</span>;
export const Bar = ({ p }) => <div className="bar"><i style={{ width: p + "%" }} /></div>;
export const Empty = ({ children }) => <div className="empty">{children}</div>;
export const Kpi = ({ label, value, sub = "", alert = false }) => (
  <div className={`kpi ${alert ? "alert" : ""}`}><small>{label}</small><b className="num">{value}</b>{sub ? <em>{sub}</em> : null}</div>
);
export const RecTag = ({ children }) => <span className="tag t-red"><span className="rec-dot" />{children}</span>;
export const SM_SELECT = { minHeight: 34, padding: "2px 8px", fontSize: 14 };

// 반 상태 태그: 종강, 수업 중, 오늘 수업, 진행 중
export function ClassStatus({ c }) {
  if (!nextSession(c)) return <Tag>종강</Tag>;
  if (isLive(c)) return <RecTag>수업 중</RecTag>;
  return isToday(c) ? <Tag kind="amb">오늘 수업</Tag> : <Tag kind="ok">진행 중</Tag>;
}
