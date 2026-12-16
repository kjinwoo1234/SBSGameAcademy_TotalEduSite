import { Empty } from "../../ui.jsx";
import { StudentClassHome } from "./StudentClassHome.jsx";
import { TeacherClassHome } from "./TeacherClassHome.jsx";
import { useData } from "../../state/data.jsx";

export function ClassHome({ course }) {
  const { me } = useData();
  if (!course) return <Empty>볼 수 있는 수업이 없습니다.</Empty>;
  return me.role === "student" ? <StudentClassHome course={course} /> : <TeacherClassHome course={course} />;
}
