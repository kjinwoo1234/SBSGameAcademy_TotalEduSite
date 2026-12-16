import { isToday, myClasses } from "../../data.js";
import { Empty, Kpi } from "../../ui.jsx";
import { ClassCard } from "../../components/ClassCard.jsx";
import { ClassReqList } from "../../components/RequestLists.jsx";
import { useData } from "../../state/data.jsx";
import { useModal } from "../../state/modal.jsx";

export function TeacherDash() {
  const { db, me } = useData();
  const { setModal } = useModal();
  const courseList = myClasses(db);
  const unanswered = courseList.reduce((sum, course) => sum + course.questions.filter(question => !question.answer).length, 0);
  const missingRec = courseList.reduce((sum, course) => sum + course.sessions.filter(session => session.rec === "녹화 없음").length, 0);
  return (
    <>
      <div className="row sp"><h2 className="flush">안녕하세요, {me.name}님</h2><button className="btn pri" onClick={() => setModal({ kind: "create" })}>개설 요청</button></div>
      <p className="lead">수업을 누르면 수업 시작·종료와 출석 체크, 커리큘럼, 공지, 과제를 다룰 수 있습니다.</p>
      <div className="kpis">
        <Kpi label="담당 수업" value={courseList.length} sub="개" />
        <Kpi label="오늘 수업" value={courseList.filter(isToday).length} sub="개" />
        <Kpi label="미답변 질문" value={unanswered} sub="건" alert={unanswered > 0} />
        <Kpi label="녹화 누락" value={missingRec} sub="회차" alert={missingRec > 0} />
      </div>
      {courseList.length ? <div className="grid">{courseList.map(course => <ClassCard key={course.id} course={course} link />)}</div> : <Empty>담당 수업이 없습니다. [개설 요청]으로 내 수업을 요청할 수 있습니다.</Empty>}
      <ClassReqList list={db.classRequests.filter(req => req.teacher === me.name)} manage={false} />
    </>
  );
}
