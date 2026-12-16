// ---------- 가짜 데이터와 계산 ----------
export const KEY = "edu-proto-v1";
export const ROLE_NAME = { student: "학생", teacher: "강사", mentor: "멘토", branch: "지점 관리자", hq: "본사" };
const UNREAL_TOPICS = ["개발 환경", "C++ 복습", "언리얼 구조", "액터와 컴포넌트", "입력 처리", "충돌과 트레이스", "UMG 기초", "UMG 바인딩", "애니메이션 블루프린트", "AI 기초"];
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

// dates(수업 날짜 목록)를 주면 그 날짜로 회차를 만들고, 없으면 start부터 이틀 간격으로 total개 만든다 (예시 데이터용)
export function makeClass({ name, teacher, days, total, done = 0, students = [], start = new Date(), dates }) {
  const sessions = [];
  if (dates) total = dates.length;
  for (let i = 0; i < total; i++) {
    const d = dates ? dates[i] : new Date(start); if (!dates) d.setDate(d.getDate() + i * 2);
    sessions.push({ no: i + 1, date: fmt(d), topic: UNREAL_TOPICS[i % UNREAL_TOPICS.length] + (i >= 10 ? ` ${Math.floor(i / 10) + 1}` : ""),
      status: i < done ? "완료" : "예정", rec: i < done ? "게시됨" : "예정", att: {} });
  }
  return { id: "c" + Math.random().toString(36).slice(2, 8), name, teacher, days, total, students: [...students], sessions, assignments: [], questions: [], notices: [] };
}
export function seed() {
  const names = ["김학생", "최학생", "정학생", "한학생", "윤학생"];
  const start = new Date(); start.setDate(start.getDate() - 46);
  const c1 = makeClass({ name: "언리얼 클라이언트 프로그래밍 3기", teacher: "박강사", days: "월·수·금 14:00–17:00", total: 60, done: 23, students: names, start });
  c1.sessions.slice(0, 23).forEach((s, i) => names.forEach(n => {
    s.att[n] = (n === "최학생" && i >= 20) || (n === "한학생" && i >= 21) ? "결석" : (n === "윤학생" && i === 15) ? "지각" : "출석";
  }));
  c1.sessions[22].rec = "녹화 없음";
  c1.assignments = [
    { title: "입력 매핑 정리", due: c1.sessions[19].date, submitted: ["김학생", "한학생", "윤학생"] },
    { title: "트레이스로 아이템 줍기", due: c1.sessions[21].date, submitted: ["김학생", "한학생", "윤학생"] },
    { title: "UMG 체력바 만들기", due: c1.sessions[25].date, submitted: [] },
  ];
  c1.questions = [
    { who: "정학생", title: "LineTrace가 자기 자신에 맞습니다", answer: "" },
    { who: "최학생", title: "Enhanced Input 컨텍스트 우선순위가 헷갈립니다", answer: "" },
    { who: "김학생", title: "컴포넌트 Attach 순서", answer: "생성자에서 SetupAttachment로 붙이면 됩니다." },
  ];
  c1.notices = [{ title: "중간 프로젝트 조 편성 안내", date: c1.sessions[20].date }];
  const c2 = makeClass({ name: "유니티 클라이언트 5기", teacher: "오강사", days: "화·목 10:00–13:00", total: 40, done: 25, start });
  return {
    user: null,
    accounts: [
      { id: "hq", name: "본사", role: "hq" },
      { id: "admin", name: "정관리", role: "branch" },
      { id: "teacher", name: "박강사", role: "teacher" },
      { id: "teacher2", name: "오강사", role: "teacher" },
      { id: "mentor", name: "이멘토", role: "mentor" },
      ...names.map((n, i) => ({ id: i ? "student" + (i + 1) : "student", name: n, role: "student", where: i % 2 ? "대면" : "원격" })),
    ],
    classes: [c1, c2],
    classRequests: [{ name: "유니티 클라이언트 6기", time: "10:00–13:00", teacher: "오강사", status: "대기", date: fmt(new Date()),
      dates: Array.from({ length: 16 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() + 14 + Math.floor(i / 2) * 7 + (i % 2) * 2); return iso(d); }) }],
    requests: [{ classId: c1.id, no: 23, changes: [{ student: "최학생", from: "결석", to: "공결" }, { student: "한학생", from: "결석", to: "지각" }],
      reason: "최학생 병원 진료 확인서 제출, 한학생은 원격 접속 오류로 늦게 입장", by: "박강사", status: "대기", date: c1.sessions[22].date }],
  };
}

// 저장소를 못 쓰는 환경(미리보기 등)에서는 메모리에만 둔다
export const store = (() => { try { localStorage.setItem(KEY + "-t", "1"); return localStorage; } catch { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => m[k] = v, removeItem: k => delete m[k] }; } })();
export function load() {
  const S = JSON.parse(store.getItem(KEY) || "null") || seed();
  S.requests ||= [];  // 출결 수정 요청이 생기기 전에 저장된 데이터
  S.classRequests ||= [];  // 수업 개설 요청이 생기기 전에 저장된 데이터
  // 학생 한 명씩 보내던 예전 요청을 회차 단위 형식으로 바꾼다
  S.requests.forEach(r => { if (!r.changes) { r.changes = [{ student: r.student, from: r.from, to: r.to }]; delete r.student; delete r.from; delete r.to; } });
  return S;
}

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
