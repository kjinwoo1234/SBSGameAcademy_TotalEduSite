import { today } from "../../data.js";
import { Empty } from "../../ui.jsx";
import { onePost } from "./classHelpers.js";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

const NoticeHead = ({ notice }) => <span><b>{notice.title}</b> <span className="meta">{notice.author} · {notice.date}</span></span>;
const NoticeBody = ({ notice }) => notice.body ? <div className="post-body">{notice.body}</div> : null;

export function Notices({ course, canTeach }) {
  const { me, refresh } = useData();
  const { toast } = useToast();
  const add = onePost(form => { course.notices.unshift({ id: crypto.randomUUID(), title: form.get("title"), body: form.get("body"), author: me.name, date: today() }); refresh(); toast("공지를 올렸습니다"); });
  const [latest, ...older] = course.notices;
  return (
    <>
      {canTeach && <form className="post-form" onSubmit={add}>
        <input name="title" placeholder="공지 제목" aria-label="공지 제목" required />
        <textarea name="body" placeholder="공지 내용" aria-label="공지 내용" required />
        <button className="btn pri">공지 올리기</button></form>}
      {latest ? <ul className="list">
        <li className="post"><NoticeHead notice={latest} /><NoticeBody notice={latest} /></li>
        {older.map(notice => <li key={notice.id} className="post"><details><summary><NoticeHead notice={notice} /></summary><NoticeBody notice={notice} /></details></li>)}
      </ul> : <Empty>공지가 없습니다</Empty>}
    </>
  );
}
