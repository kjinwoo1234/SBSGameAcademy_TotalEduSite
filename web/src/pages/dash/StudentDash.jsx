import { isLive, myClasses } from "../../data.js";
import { Empty, Kpi } from "../../ui.jsx";
import { ClassCard } from "../../components/ClassCard.jsx";
import { useData } from "../../state/data.jsx";

export function StudentDash() {
  const { db, me } = useData();
  const courseList = myClasses(db);
  const todo = courseList.reduce((sum, course) => sum + course.assignments.filter(assignment => !assignment.submitted.includes(me.name)).length, 0);
  const waiting = courseList.reduce((sum, course) => sum + course.questions.filter(question => question.who === me.name && !question.answer).length, 0);
  return (
    <>
      <h2>안녕하세요, {me.name}님</h2><p className="lead">수업을 누르면 커리큘럼, 공지, 과제, 녹화본을 볼 수 있습니다.</p>
      <div className="kpis">
        <Kpi label="듣는 수업" value={courseList.length} sub="개" />
        <Kpi label="지금 수업 중" value={courseList.filter(isLive).length} sub="개" alert={courseList.some(isLive)} />
        <Kpi label="남은 과제" value={todo} sub="건" alert={todo > 0} />
        <Kpi label="답변 대기 질문" value={waiting} sub="건" />
      </div>
      {courseList.length ? <div className="grid">{courseList.map(course => <ClassCard key={course.id} course={course} link />)}</div> : <Empty>아직 등록된 수업이 없습니다. 지점에 문의하세요.</Empty>}
    </>
  );
}
