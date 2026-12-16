import { Empty, Tag } from "../../ui.jsx";
import { done } from "./classHelpers.js";
import { useToast } from "../../state/toast.jsx";

export function Recordings({ course }) {
  const { toast } = useToast();
  const list = done(course);
  if (!list.length) return <Empty>녹화본이 없습니다</Empty>;
  return (
    <div className="vgrid">{list.slice().reverse().map(session => {
      const posted = session.rec === "게시됨";
      const thumb = <><span className="tn num">{session.no}</span>{posted && <span className="play" aria-hidden="true">▶</span>}<span className="tt">{session.topic}</span></>;
      return (
        <div key={session.no} className="vcard">
          {posted
            ? <button type="button" className="thumb" aria-label={`${session.no}회차 녹화본 재생`} onClick={() => toast(`${session.no}회차 녹화본 재생 (가짜)`)}>{thumb}</button>
            : <div className="thumb">{thumb}</div>}
          <div className="vb"><span className="meta">{session.date}</span>{posted ? <Tag kind="ok">다시보기</Tag> : <Tag kind="red">{session.rec}</Tag>}</div>
        </div>
      );
    })}</div>
  );
}
