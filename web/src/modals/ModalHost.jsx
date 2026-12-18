import { useEffect, useRef } from "react";
import { BreakModal } from "./BreakModal.jsx";
import { AttReqModal } from "./AttReqModal.jsx";
import { CreateModal } from "./CreateModal.jsx";
import { LessonModal } from "./LessonModal.jsx";

const MODALS = { break: BreakModal, attReq: AttReqModal, create: CreateModal, lesson: LessonModal };

export function ModalHost({ modal, close }) {
  const box = useRef(null);
  useEffect(() => {
    if (!modal) return;
    const opener = document.activeElement;
    if (!box.current.contains(document.activeElement)) box.current.querySelector("input, select, button")?.focus();
    const onKey = e => { if (e.key === "Escape") close(); };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [modal, close]);

  if (!modal) return null;
  const Body = MODALS[modal.kind];
  return (
    <div className="modal on" ref={box} onClick={e => { if (e.target === e.currentTarget) close(); }}>
      <Body {...modal} close={close} />
    </div>
  );
}
