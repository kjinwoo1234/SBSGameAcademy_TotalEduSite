import { today } from "../../data.js";
import { Empty } from "../../ui.jsx";
import { onePost } from "./classHelpers.js";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

export function Notices({ course, canTeach }) {
  const { refresh } = useData();
  const { toast } = useToast();
  const add = onePost(form => { course.notices.unshift({ title: form.get("title"), date: today() }); refresh(); toast("공지를 올렸습니다"); });
  return (
    <>
      {canTeach && <form className="row addform" onSubmit={add}><input name="title" placeholder="공지 제목" aria-label="공지 제목" required /><button className="btn pri">공지 올리기</button></form>}
      {course.notices.length ? <ul className="list">{course.notices.map((notice, i) => <li key={i}>{notice.title}<span className="meta">{notice.date}</span></li>)}</ul> : <Empty>공지가 없습니다</Empty>}
    </>
  );
}
