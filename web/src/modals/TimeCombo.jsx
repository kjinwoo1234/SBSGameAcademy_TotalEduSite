import { useEffect, useRef, useState } from "react";
import { HOURS_PER_DAY, MIN_PER_HOUR, hourMin, parseHourMin } from "../data.js";

const DEFAULT_HOUR = 9;

export function Combo({ label, text, setText }) {
  const [open, setOpen] = useState(false);
  const box = useRef(), list = useRef();
  const minutes = parseHourMin(text);
  const cur = Number.isNaN(minutes) ? DEFAULT_HOUR * MIN_PER_HOUR : Math.floor(minutes / MIN_PER_HOUR) * MIN_PER_HOUR;
  useEffect(() => {
    if (!open) return;
    list.current.querySelector(".on")?.scrollIntoView({ block: "center" });
    const away = e => { if (!box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("click", away);
    return () => document.removeEventListener("click", away);
  }, [open]);
  return (
    <span className="combo" ref={box}>
      <input value={text} inputMode="numeric" aria-label={`${label} 시간`} autoComplete="off"
        onChange={e => setText(e.target.value)} onBlur={() => { if (!Number.isNaN(minutes)) setText(hourMin(minutes)); }} />
      <button type="button" className="cbtn" aria-label={`${label} 시간 목록`} aria-expanded={open} onClick={() => setOpen(o => !o)}>▾</button>
      <div className="clist" role="listbox" hidden={!open} ref={list}>{Array.from({ length: HOURS_PER_DAY }, (_, hour) => (
        <button key={hour} type="button" role="option" className={hour * MIN_PER_HOUR === cur ? "on" : ""} onClick={() => { setText(hourMin(hour * MIN_PER_HOUR)); setOpen(false); }}>{hourMin(hour * MIN_PER_HOUR)}</button>
      ))}</div>
    </span>
  );
}
