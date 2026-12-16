import { Empty, Tag } from "../../ui.jsx";
import { onePost, useSubmitAsg } from "./classHelpers.js";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

const DUE_CHOICES = 10;

export function Assignments({ course, canTeach }) {
  const { me, refresh } = useData();
  const { toast } = useToast();
  const submitAsg = useSubmitAsg();
  const add = onePost(form => { course.assignments.push({ title: form.get("title"), due: form.get("due"), submitted: [] }); refresh(); toast("과제를 냈습니다"); });
  return (
    <>
      {canTeach && <form className="row addform" onSubmit={add}><input name="title" placeholder="과제 제목" aria-label="과제 제목" required />
        <select name="due" aria-label="마감 회차 날짜" className="no-grow">{course.sessions.filter(session => session.status !== "완료").slice(0, DUE_CHOICES).map(session => <option key={session.no}>{session.date}</option>)}</select>
        <button className="btn pri">과제 내기</button></form>}
      {course.assignments.length ? <ul className="list">{course.assignments.map((assignment, i) => (
        <li key={i}><span>{assignment.title}<br /><span className="meta">마감 {assignment.due}</span></span><span>{me.role === "student"
          ? (assignment.submitted.includes(me.name) ? <Tag kind="ok">제출함</Tag> : <button className="btn sm pri" onClick={() => submitAsg(assignment)}>제출</button>)
          : <><span className="num">{assignment.submitted.length}/{course.students.length}</span> <span className="meta">제출</span></>}</span></li>
      ))}</ul> : <Empty>과제가 없습니다</Empty>}
    </>
  );
}
