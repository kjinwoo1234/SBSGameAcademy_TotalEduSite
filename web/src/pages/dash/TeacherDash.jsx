import { useEffect, useState } from "react";
import { api } from "../../api.js";
import { importLessons, isToday, myClasses } from "../../data.js";
import { Empty, Kpi } from "../../ui.jsx";
import { ClassCard } from "../../components/ClassCard.jsx";
import { ClassReqList } from "../../components/RequestLists.jsx";
import { useData } from "../../state/data.jsx";
import { useModal } from "../../state/modal.jsx";

export function TeacherDash() {
  const { db, me, refresh } = useData();
  const { setModal } = useModal();
  const [loaded, setLoaded] = useState(false);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!me.teacherNo) return;
    api("timetable?teacher=" + encodeURIComponent(me.teacherNo)).then(
      timetable => { importLessons(db, timetable.classes, me.teacherNo); setLoaded(true); refresh(); },
      e => setErr(e.message),
    );
  }, [db, me.teacherNo, refresh]);

  const courseList = myClasses(db);
  const unanswered = courseList.reduce((sum, course) => sum + course.questions.filter(question => !question.answer).length, 0);
  const missingRec = courseList.reduce((sum, course) => sum + course.sessions.filter(session => session.rec === "녹화 없음").length, 0);
  const emptyText = !me.teacherNo ? "인트라넷 강사 번호가 없어 시간표에서 담당 수업을 찾을 수 없습니다." : err || (!loaded ? "인트라넷 시간표에서 담당 수업을 불러오는 중입니다" : "담당 수업이 없습니다. [개설 요청]으로 내 수업을 요청할 수 있습니다.");
  return (
    <>
      <div className="row sp"><h2 className="flush">안녕하세요, {me.name}님</h2><button className="btn pri" onClick={() => setModal({ kind: "create" })}>개설 요청</button></div>
      <p className="lead">인트라넷 시간표에서 내가 주강사나 보조강사인 앞으로 30일 수업입니다. 수업을 누르면 수업 시작·종료와 출석 체크, 커리큘럼, 공지, 과제를 다룰 수 있습니다.</p>
      <div className="kpis">
        <Kpi label="담당 수업" value={courseList.length} sub="개" />
        <Kpi label="오늘 수업" value={courseList.filter(isToday).length} sub="개" />
        <Kpi label="미답변 질문" value={unanswered} sub="건" alert={unanswered > 0} />
        <Kpi label="녹화 누락" value={missingRec} sub="회차" alert={missingRec > 0} />
      </div>
      <div aria-live="polite">
        {courseList.length ? <div className="grid">{courseList.map(course => <ClassCard key={course.id} course={course} link />)}</div> : <Empty>{emptyText}</Empty>}
      </div>
      <ClassReqList list={db.classRequests.filter(req => req.teacher === me.name)} manage={false} />
    </>
  );
}
