import { Empty } from "../../ui.jsx";
import { StudentClassHome } from "./StudentClassHome.jsx";
import { TeacherClassHome } from "./TeacherClassHome.jsx";
import { Attendance } from "./Attendance.jsx";
import { teachesCourse } from "../../data.js";
import { useData } from "../../state/data.jsx";

export function ClassHome({ course }) {
  const { me } = useData();
  if (!course) return <Empty>볼 수 있는 수업이 없습니다.</Empty>;
  const canReq = me.role === "teacher" && teachesCourse(me, course);
  return (
    <>
      {me.role === "student" ? <StudentClassHome course={course} /> : <TeacherClassHome course={course} />}
      <div className="card"><h3>출결</h3><Attendance course={course} canReq={canReq} /></div>
    </>
  );
}
