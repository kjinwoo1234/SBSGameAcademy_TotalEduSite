import { Empty } from "../../ui.jsx";
import { Curriculum } from "./Curriculum.jsx";
import { Notices } from "./Notices.jsx";
import { Assignments } from "./Assignments.jsx";
import { Questions } from "./Questions.jsx";
import { Recordings } from "./Recordings.jsx";
import { Attendance } from "./Attendance.jsx";
import { teachesCourse } from "../../data.js";
import { useData } from "../../state/data.jsx";
import { PageName } from "../../pageName.js";

const TABS = { [PageName.CURRICULUM]: Curriculum, [PageName.NOTICES]: Notices, [PageName.ASSIGNMENTS]: Assignments, [PageName.QUESTIONS]: Questions, [PageName.RECORDINGS]: Recordings, [PageName.ATTENDANCE]: Attendance };
export const CLASS_TABS = Object.keys(TABS);

export function ClassPage({ course, page }) {
  const { me } = useData();
  if (!course) return <Empty>볼 수 있는 반이 없습니다.</Empty>;
  const Body = TABS[page];
  const canTeach = me.role === "teacher" || me.role === "branch", canReq = me.role === "teacher" && teachesCourse(me, course);
  return <div className="card"><Body course={course} canTeach={canTeach} canReq={canReq} /></div>;
}
