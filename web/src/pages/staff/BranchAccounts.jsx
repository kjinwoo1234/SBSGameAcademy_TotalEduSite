import { findCourse, ROLE_NAME } from "../../data.js";
import { Tag } from "../../ui.jsx";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

export function BranchAccounts() {
  const { db, refresh } = useData();
  const { toast } = useToast();
  const register = e => {
    e.preventDefault();
    const form = new FormData(e.target), name = form.get("name").trim(), role = form.get("role"), cid = form.get("cls");
    if (db.accounts.some(account => account.name === name)) { toast("같은 이름이 이미 있습니다"); return; }
    const id = role + (db.accounts.filter(account => account.role === role).length + 1);
    db.accounts.push({ id, name, role, where: form.get("where") });
    if (role === "student" && cid) findCourse(db, cid).students.push(name);
    e.target.reset(); refresh(); toast(`${name} 계정을 만들었습니다. 아이디: ${id}`);
  };
  return (
    <>
      <h2>계정</h2><p className="lead">등록하면 로그인 아이디가 만들어집니다. 다른 지점 계정은 보이지 않습니다.</p>
      <div className="card"><h3>계정 등록</h3>
        <form className="row" onSubmit={register}>
          <input name="name" placeholder="이름" aria-label="이름" required />
          <select name="role" aria-label="역할"><option value="student">학생</option><option value="teacher">강사</option><option value="mentor">멘토</option></select>
          <select name="where" aria-label="수강 방식"><option>대면</option><option>원격</option></select>
          <select name="cls" aria-label="수강 반"><option value="">반 (학생만)</option>{db.classes.map(course => <option key={course.id} value={course.id}>{course.name}</option>)}</select>
          <button className="btn pri">등록</button>
        </form></div>
      <div className="card"><div className="scroll"><table><tbody>
        <tr><th>이름</th><th>역할</th><th>아이디</th><th>수강 반</th></tr>
        {db.accounts.filter(account => account.role !== "hq").map(account => (
          <tr key={account.id}><td><b>{account.name}</b></td><td><Tag kind={account.role === "student" ? "ok" : ""}>{ROLE_NAME[account.role]}</Tag></td>
            <td className="num">{account.id}</td><td className="meta">{db.classes.filter(course => course.students.includes(account.name)).map(course => course.name).join(", ")}</td></tr>
        ))}
      </tbody></table></div></div>
    </>
  );
}
