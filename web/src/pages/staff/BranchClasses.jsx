import { useState } from "react";
import { attendanceRate, doneCount, percentText, progressPct } from "../../data.js";
import { Bar, Kpi } from "../../ui.jsx";
import { ClassReqList, RequestList } from "../../components/RequestLists.jsx";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";
import { useNav } from "../../state/nav.jsx";
import { useModal } from "../../state/modal.jsx";

export function BranchClasses() {
  const { db, refresh } = useData();
  const { toast } = useToast();
  const { openClass } = useNav();
  const { setModal } = useModal();
  const teachers = db.accounts.filter(account => account.role === "teacher"), students = db.accounts.filter(account => account.role === "student");
  const waiting = db.requests.filter(req => req.status === "대기");
  const setTeacher = (course, name) => { course.teacher = name; refresh(); toast(name ? `강사를 ${name}(으)로 지정했습니다` : "강사 지정을 풀었습니다"); };
  return (
    <>
      <div className="row sp"><h2 className="flush">반 관리</h2><button className="btn pri" onClick={() => setModal({ kind: "create" })}>수업 개설</button></div>
      <p className="lead">시범 지점의 반과 수강생을 관리합니다.</p>
      <div className="kpis">
        <Kpi label="운영 반" value={db.classes.length} sub="개" /><Kpi label="학생" value={students.length} sub="명" /><Kpi label="강사" value={teachers.length} sub="명" />
        <Kpi label="출결 수정 요청" value={waiting.length} sub="건 대기" alert={waiting.length > 0} />
      </div>
      <div className="card gap-b"><RequestList list={waiting} manage /></div>
      <ClassReqList list={db.classRequests.filter(req => req.status === "대기")} manage />
      <div className="card"><div className="scroll"><table><tbody>
        <tr><th>반</th><th>강사</th><th>수강생</th><th>출석률</th><th>진도</th><th>학생 추가</th></tr>
        {db.classes.map(course => (
          <tr key={course.id}>
            <td><button type="button" className="lnk" onClick={() => openClass(course.id)}><b>{course.name}</b></button></td>
            <td><select aria-label="강사 지정" className="sm-select" value={course.teacher || ""} onChange={e => setTeacher(course, e.target.value)}>
              <option value="">미정</option>{teachers.map(teacher => <option key={teacher.id}>{teacher.name}</option>)}</select></td>
            <td className="num">{course.students.length}</td><td className="num">{percentText(attendanceRate(course))}</td>
            <td><Bar p={progressPct(course)} /><span className="meta num">{doneCount(course)}/{course.total}</span></td>
            <td><Enroll course={course} students={students} /></td>
          </tr>
        ))}
      </tbody></table></div></div>
    </>
  );
}

function Enroll({ course, students }) {
  const { refresh } = useData();
  const { toast } = useToast();
  const [name, setName] = useState("");
  const add = () => { if (!name) return; course.students.push(name); setName(""); refresh(); toast(`${name} 학생을 추가했습니다`); };
  return (
    <div className="row">
      <select aria-label={`${course.name}에 추가할 학생`} className="sm-select" value={name} onChange={e => setName(e.target.value)}><option value="">학생 선택</option>
        {students.filter(student => !course.students.includes(student.name)).map(student => <option key={student.id}>{student.name}</option>)}</select>
      <button className="btn sm" onClick={add}>추가</button>
    </div>
  );
}
