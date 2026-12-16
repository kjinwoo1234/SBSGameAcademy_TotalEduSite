// ---------- 데이터와 계산 ----------
export const ROLE_NAME = { student: "학생", teacher: "강사", mentor: "멘토", branch: "지점 관리자", hq: "본사" };
export const ATT_MARK = { 출석: "O", 지각: "L", 공결: "R", 결석: "X" };
export const ATT_OPTS = ["출석", "지각", "공결", "결석"];

export const fmt = d => `${d.getMonth() + 1}/${d.getDate()}`;
export const today = () => fmt(new Date());
export const WEEK = ["일", "월", "화", "수", "목", "금", "토"];
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const fromIso = s => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
// 고른 날짜의 요일과 수업 시간으로 "월·수 19:00–22:00" 같은 표시를 만든다
export const daysLabel = (dates, time) => [...new Set(dates.map(s => fromIso(s).getDay()))].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7)).map(w => WEEK[w]).join("·") + (time ? " " + time : "");
export const mmdd = isoDate => isoDate.slice(5).replace("-", "/");

// 수업 날짜 목록으로 회차를 만든다. 주제는 커리큘럼을 정할 때 채운다
function makeClass({ name, teacher, days, dates }) {
  const sessions = dates.map((d, i) => ({ no: i + 1, date: fmt(d), topic: "", status: "예정", rec: "예정", att: {} }));
  return { id: "c" + Math.random().toString(36).slice(2, 8), name, teacher, days, total: dates.length, students: [], sessions, assignments: [], questions: [], notices: [] };
}
// 서버가 생기기 전까지 데이터는 메모리에만 있고, 새로고침하면 빈 상태로 돌아간다
export const emptyState = () => ({ user: null, accounts: [], classes: [], classRequests: [], requests: [] });
export const me = S => S.accounts.find(a => a.id === S.user);
export const cls = (S, id) => S.classes.find(c => c.id === id);
export const accountOf = (S, name) => S.accounts.find(a => a.name === name);
export const doneCount = c => c.sessions.filter(s => s.status === "완료").length;
export const nextSession = c => c.sessions.find(s => s.status !== "완료");
export const isLive = c => nextSession(c)?.status === "수업 중";
export const isToday = c => nextSession(c)?.date === today();
export function myClasses(S) {
  const u = me(S);
  if (u.role === "student") return S.classes.filter(c => c.students.includes(u.name));
  if (u.role === "teacher") return S.classes.filter(c => c.teacher === u.name);
  return S.classes;
}
export function absentRun(c, name) {
  let n = 0;
  for (const s of c.sessions.filter(s => s.status === "완료").reverse()) { if (s.att[name] === "결석") n++; else break; }
  return n;
}
export function missing(c, name) {
  // 마감이 지났고, 학생이 반에 들어온 뒤(첫 출결 이후) 마감인 과제만 센다
  const now = c.sessions.indexOf(nextSession(c)), joined = c.sessions.findIndex(s => s.att[name]);
  if (joined < 0) return 0;
  return c.assignments.filter(a => { const d = c.sessions.findIndex(s => s.date === a.due); return !a.submitted.includes(name) && d >= joined && (now < 0 || d < now); }).length;
}
export function attRate(c) {  // 출결 기록이 없으면 null
  let all = 0, ok = 0;
  c.sessions.forEach(s => Object.values(s.att).forEach(v => { all++; if (v !== "결석") ok++; }));
  return all ? Math.round(ok / all * 100) : null;
}
export const pct = r => r == null ? "-" : r + "%";
export const pendingReq = (S, cid, no) => S.requests.find(r => r.classId === cid && r.no === no && r.status === "대기");
export const clock = s => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;

// 수업 시간: 자정부터 분. "19:10", "19시10분", "1910", "19" 모두 받고, 잘못 적으면 NaN
export const hm = m => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
export function parseHm(t) {
  const d = String(t).replace(/[^\d:]/g, " ").trim().match(/^(\d{1,2})(?:[: ]+(\d{1,2})|(\d{2}))?$/);
  if (!d) return NaN;
  const h = +d[1], m = +(d[2] ?? d[3] ?? 0);
  return h <= 23 && m <= 59 ? h * 60 + m : NaN;
}
export const lenText = len => Number.isNaN(len) ? "19:10처럼 적어 주세요" : len <= 0 ? "종료가 시작보다 늦어야 합니다"
  : [len >= 60 ? Math.floor(len / 60) + "시간" : "", len % 60 ? len % 60 + "분" : ""].filter(Boolean).join(" ");
// 학생·강사는 대시보드에서 수업을 눌러 들어오고, 수업 홈(내 현황·수업 진행)이 첫 탭이다
export const DASH_ROLES = ["student", "teacher"];
// 개설 요청(또는 바로 개설)으로 반을 만든다. r = { name, teacher, time, dates: ["YYYY-MM-DD"] }
export function openFrom(S, r) {
  const c = makeClass({ name: r.name, teacher: r.teacher, days: daysLabel(r.dates, r.time), dates: r.dates.map(fromIso) });
  S.classes.push(c); return c;
}
