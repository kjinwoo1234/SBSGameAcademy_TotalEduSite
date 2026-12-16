import { useState } from "react";
import { daysLabel, toIso, isoDateLabel, WEEK } from "../data.js";

export function Calendar({ picked, setPicked }) {
  const [shown, setYm] = useState(() => { const offset = new Date(); return { y: offset.getFullYear(), m: offset.getMonth() }; });
  const move = offset => { const day = new Date(shown.y, shown.m + offset, 1); setYm({ y: day.getFullYear(), m: day.getMonth() }); };
  const toggle = dateKey => { const updated = new Set(picked); updated.has(dateKey) ? updated.delete(dateKey) : updated.add(dateKey); setPicked(updated); };
  const first = new Date(shown.y, shown.m, 1), last = new Date(shown.y, shown.m + 1, 0).getDate(), todayIso = toIso(new Date());
  const sorted = [...picked].sort();
  return (
    <div className="calbox">
      <div className="row sp"><button type="button" className="btn sm" onClick={() => move(-1)} aria-label="이전 달">‹</button><b>{shown.y}년 {shown.m + 1}월</b>
        <button type="button" className="btn sm" onClick={() => move(1)} aria-label="다음 달">›</button></div>
      <div className="cal">
        {WEEK.map(weekday => <span key={weekday} className="cw">{weekday}</span>)}
        {Array.from({ length: first.getDay() }, (_, i) => <span key={"b" + i} />)}
        {Array.from({ length: last }, (_, i) => {
          const day = i + 1, dateKey = toIso(new Date(shown.y, shown.m, day)), on = picked.has(dateKey);
          return <button key={dateKey} type="button" className={`cday ${on ? "on" : ""} ${dateKey === todayIso ? "today" : ""}`} aria-pressed={on} aria-label={`${shown.m + 1}월 ${day}일`} onClick={() => toggle(dateKey)}>{day}</button>;
        })}
      </div>
      <div className="meta">고른 수업 날짜 <b className="num ink">{picked.size}</b>회
        {picked.size ? ` · ${daysLabel(sorted, "")} · ${isoDateLabel(sorted[0])}부터` : " · 날짜를 눌러 고르고, 다시 누르면 뺍니다"}</div>
    </div>
  );
}
