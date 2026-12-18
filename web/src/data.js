export const ROLE_NAME = { student: "학생", teacher: "강사", mentor: "멘토", branch: "지점 관리자", hq: "본사" };
export const ATT_MARK = { 출석: "O", 지각: "L", 조퇴: "E", 공결: "R", 결석: "X" };
export const ATT_OPTS = ["출석", "지각", "조퇴", "공결", "결석"];
export const MAX_TOPIC_LENGTH = 100;

export const MIN_PER_HOUR = 60, SEC_PER_MIN = 60, HOURS_PER_DAY = 24, PERCENT = 100;
export const pad2 = n => String(n).padStart(2, "0");
const clock = (n, unit) => `${pad2(Math.floor(n / unit))}:${pad2(n % unit)}`;

export const dateLabel = d => `${d.getMonth() + 1}/${d.getDate()}`;
export const today = () => dateLabel(new Date());
export const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
const MONDAY = WEEK.indexOf("월");
const mondayFirst = w => (w - MONDAY + WEEK.length) % WEEK.length;
export const toIso = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
export const fromIso = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
export const daysLabel = (dates, time) => [...new Set(dates.map(s => fromIso(s).getDay()))].sort((a, b) => mondayFirst(a) - mondayFirst(b)).map(w => WEEK[w]).join("·") + (time ? " " + time : "");
export const isoDateLabel = isoDate => { const [, m, d] = isoDate.split("-"); return `${m}/${d}`; };

function makeClass({ name, teacher, days, dates, topics = {} }) {
  const sessions = dates.map((d, i) => ({ no: i + 1, date: dateLabel(d), iso: toIso(d), topic: topics[toIso(d)] ?? "", status: "예정", rec: "예정", att: {} }));
  return { id: "c" + crypto.randomUUID(), name, teacher, days, total: dates.length, students: [], sessions, assignments: [], questions: [], notices: [] };
}
export const emptyDb = () => ({ user: null, accounts: [], classes: [], classRequests: [], requests: [], attendance: [] });
export const signOut = db => { db.user = null; db.attendance = []; };
export const signIn = (db, { id, name, role, teacherNo, attendance }) => {
  db.accounts = [...db.accounts.filter(a => a.id !== id), { id, name, role, teacherNo }];
  db.user = id;
  db.attendance = attendance ?? [];
};
export const markAtt = (session, names, state) => { for (const name of names) session.att[name] = state; };
export const currentUser = db => db.accounts.find(a => a.id === db.user);
export const findCourse = (db, id) => db.classes.find(course => course.id === id);
export const doneCount = course => course.sessions.filter(s => s.status === "완료").length;
export const progressPct = course => doneCount(course) / course.total * PERCENT;
export const nextSession = course => course.sessions.find(s => s.status !== "완료");
export const isLive = course => nextSession(course)?.status === "수업 중";
export const isToday = course => nextSession(course)?.date === today();
export const teachesCourse = (me, course) => course.teacherNos ? course.teacherNos.includes(me.teacherNo) : course.teacher === me.name;
export function myClasses(db) {
  const me = currentUser(db);
  if (me.role === "student") return db.classes.filter(course => course.students.includes(me.name));
  if (me.role === "teacher") return db.classes.filter(course => teachesCourse(me, course));
  return db.classes;
}
export function absentStreak(course, name) {
  let n = 0;
  for (const s of course.sessions.filter(s => s.status === "완료").reverse()) { if (s.att[name] === "결석") n++; else break; }
  return n;
}
export function missingCount(course, name) {
  const now = course.sessions.indexOf(nextSession(course)), joined = course.sessions.findIndex(s => s.att[name]);
  if (joined < 0) return 0;
  return course.assignments.filter(a => { const d = course.sessions.findIndex(s => s.date === a.due); return !a.submitted.includes(name) && d >= joined && (now < 0 || d < now); }).length;
}
const MS_PER_SEC = 1000, MS_PER_DAY = HOURS_PER_DAY * MIN_PER_HOUR * SEC_PER_MIN * MS_PER_SEC;
export const CARE = { NEED_STREAK: 2, NEED_RATE: 70, RATE_MIN_RECORDS: 3, NEED_MISSING: 2, LOG_STALE_DAYS: 14 };
export function careStatus({ course, name, lastLog, now }) {
  const marks = course.sessions.filter(s => s.status === "완료" && s.att[name]).map(s => s.att[name]);
  const absent = marks.filter(m => m === "결석").length, streak = absentStreak(course, name), missing = missingCount(course, name);
  const rate = marks.length ? Math.round((marks.length - absent) / marks.length * PERCENT) : null;
  const need = [
    streak >= CARE.NEED_STREAK && `연속 결석 ${streak}회`,
    marks.length >= CARE.RATE_MIN_RECORDS && rate < CARE.NEED_RATE && `출석률 ${rate}%`,
    missing >= CARE.NEED_MISSING && `과제 미제출 ${missing}건`,
  ].filter(Boolean);
  if (need.length) return { level: "관리 필요", reasons: need };
  const logDays = lastLog ? Math.floor((now - lastLog) / MS_PER_DAY) : null;
  const caution = [
    absent > 0 && `결석 ${absent}회`,
    missing > 0 && `과제 미제출 ${missing}건`,
    logDays === null ? "관리 기록 없음" : logDays >= CARE.LOG_STALE_DAYS && `관리 기록 ${logDays}일 없음`,
  ].filter(Boolean);
  return { level: caution.length ? "주의" : "정상", reasons: caution };
}
export function attendanceRate(course) {
  let all = 0, ok = 0;
  course.sessions.forEach(s => Object.values(s.att).forEach(v => { all++; if (v !== "결석") ok++; }));
  return all ? Math.round(ok / all * PERCENT) : null;
}
export const percentText = r => r == null ? "-" : r + "%";
export const pendingRequest = (db, cid, no) => db.requests.find(r => r.classId === cid && r.no === no && r.status === "대기");
export const timerText = s => clock(s, SEC_PER_MIN);

export const hourMin = m => clock(m, MIN_PER_HOUR);
export function parseHourMin(t) {
  const d = String(t).replace(/[^\d:]/g, " ").trim().match(/^(\d{1,2})(?:[: ]+(\d{1,2})|(\d{2}))?$/);
  if (!d) return NaN;
  const h = +d[1], m = +(d[2] ?? d[3] ?? 0);
  return h < HOURS_PER_DAY && m < MIN_PER_HOUR ? h * MIN_PER_HOUR + m : NaN;
}
export const durationText = len => Number.isNaN(len) ? "19:10처럼 적어 주세요" : len <= 0 ? "종료가 시작보다 늦어야 합니다"
  : [len >= MIN_PER_HOUR ? Math.floor(len / MIN_PER_HOUR) + "시간" : "", len % MIN_PER_HOUR ? len % MIN_PER_HOUR + "분" : ""].filter(Boolean).join(" ");
export const DASH_ROLES = ["student", "teacher"];
export function openCourseFrom(db, r) {
  const course = makeClass({ name: r.name, teacher: r.teacher, days: daysLabel(r.dates, r.time), dates: r.dates.map(fromIso) });
  db.classes.push(course); return course;
}
function fillAttendance(course, book) {
  const todayIso = toIso(new Date());
  course.students = book.students.map(s => s.name);
  book.dates.forEach((date, i) => {
    const session = course.sessions[i];
    if (date < todayIso) session.status = "완료";
    for (const s of book.students) if (s.att[date]) session.att[s.name] = s.att[date];
  });
}
export function importLessons(db, lessons, teacherNo) {
  for (const lesson of lessons) {
    let course = db.classes.find(c => c.lessonId === lesson.id);
    if (!course) {
      const book = db.attendance.find(b => b.id === lesson.id);
      const dates = book ? book.dates : lesson.sessions.map(s => s.date);
      course = { ...makeClass({ name: lesson.subject, teacher: lesson.teacher, days: lesson.days, dates: dates.map(fromIso), topics: lesson.topics }), lessonId: lesson.id, teacherNos: [] };
      if (book) fillAttendance(course, book);
      db.classes.push(course);
    }
    if (!course.teacherNos.includes(teacherNo)) course.teacherNos.push(teacherNo);
  }
}
