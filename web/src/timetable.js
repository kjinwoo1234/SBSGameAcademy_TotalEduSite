import { WEEK, pad2, toIso } from "./data.js";

const hourMin = d => `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

export const runsOn = (lesson, d) => lesson.startDate <= toIso(d) && toIso(d) <= lesson.endDate && lesson.days.includes(WEEK[d.getDay()]);
export const notStarted = (lesson, d) => toIso(d) < lesson.startDate;
export const inLesson = (lesson, d) => runsOn(lesson, d) && lesson.startTime <= hourMin(d) && hourMin(d) < lesson.endTime;
export const fetchedLabel = iso => { const d = new Date(iso); return `${d.getMonth() + 1}/${d.getDate()} ${hourMin(d)}`; };
