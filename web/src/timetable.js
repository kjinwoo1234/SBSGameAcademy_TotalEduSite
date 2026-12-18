import { WEEK, fromIso, isoDateLabel, pad2, toIso } from "./data.js";

const hourMin = d => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
const sessionOn = (lesson, d) => lesson.sessions.find(s => s.date === toIso(d));

export const sessionState = (session, d) => {
  const day = toIso(d), time = hourMin(d);
  if (session.date < day || (session.date === day && session.endTime <= time)) return "done";
  return session.date === day && session.startTime <= time ? "live" : "upcoming";
};
export const runsOn = (lesson, d) => Boolean(sessionOn(lesson, d));
export const notStarted = (lesson, d) => toIso(d) < lesson.startDate;
export const inLesson = (lesson, d) => {
  const session = sessionOn(lesson, d);
  return Boolean(session) && sessionState(session, d) === "live";
};
export const nextSession = (lesson, d) => lesson.sessions.find(s => sessionState(s, d) !== "done");
export const sessionDay = (session, d) => session.date === toIso(d) ? "오늘" : `${isoDateLabel(session.date)}(${WEEK[fromIso(session.date).getDay()]})`;
export const fetchedLabel = iso => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${hourMin(d)}`; };
const COURSE_STATUS = { done: "완료", live: "수업 중", upcoming: "예정" };
export const lessonCourse = (lesson, d) => ({
  id: lesson.id, name: lesson.subject, teacher: lesson.teacher, days: lesson.days, total: lesson.sessions.length,
  sessions: lesson.sessions.map((s, i) => ({ no: i + 1, date: isoDateLabel(s.date), topic: lesson.topics?.[s.date] ?? "", status: COURSE_STATUS[sessionState(s, d)], rec: "예정", att: {} })),
});
