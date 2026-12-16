import { useData } from "../../state/data.jsx";
import { useToast } from "../../state/toast.jsx";


export function useSubmitAsg() {
  const { me, refresh } = useData();
  const { toast } = useToast();
  return a => {
    if (!a.submitted.includes(me.name)) a.submitted.push(me.name);
    refresh();
    toast("제출했습니다 (가짜 파일)");
  };
}

export const done = course => course.sessions.filter(s => s.status === "완료");
export const onePost = fn => e => { e.preventDefault(); fn(new FormData(e.target)); e.target.reset(); };
