import { pad2, toIso } from "./data.js";

const hourMin = d => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const sessionOn = (lesson, d) => lesson.sessions.find(s => s.date === toIso(d));

export const runsOn = (lesson, d) => Boolean(sessionOn(lesson, d));
export const notStarted = (lesson, d) => toIso(d) < lesson.startDate;
export const inLesson = (lesson, d) => {
  const session = sessionOn(lesson, d);
  return Boolean(session) && session.startTime <= hourMin(d) && hourMin(d) < session.endTime;
};
export const nextSession = (lesson, d) => lesson.sessions.find(s => s.date > toIso(d) || (s.date === toIso(d) && hourMin(d) < s.endTime));
export const fetchedLabel = iso => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${hourMin(d)}`; };
