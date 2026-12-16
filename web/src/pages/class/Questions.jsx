import { Empty, Tag } from "../../ui.jsx";
import { onePost } from "./classHelpers.js";
import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";

export function Questions({ course, canTeach }) {
  const { me, refresh } = useData();
  const { toast } = useToast();
  const ask = onePost(form => { course.questions.unshift({ who: me.name, title: form.get("title"), answer: "" }); refresh(); toast("질문을 올렸습니다"); });
  const answer = question => { const answerText = prompt("답변 내용"); if (answerText) { question.answer = answerText; refresh(); toast("답변했습니다"); } };
  return (
    <>
      {me.role === "student" && <form className="row addform" onSubmit={ask}><input name="title" placeholder="질문 내용" aria-label="질문 내용" required /><button className="btn pri">질문하기</button></form>}
      {course.questions.length ? <ul className="list">{course.questions.map((question, i) => (
        <li key={i} className="at-top"><div><b>{question.title}</b> <span className="meta">{question.who}</span>{question.answer && <div className="ans">{question.answer}</div>}</div>
          <span>{question.answer ? <Tag kind="ok">답변 완료</Tag> : canTeach || me.role === "mentor" ? <button className="btn sm" onClick={() => answer(question)}>답변</button> : <Tag kind="amb">미답변</Tag>}</span></li>
      ))}</ul> : <Empty>질문이 없습니다</Empty>}
    </>
  );
}
