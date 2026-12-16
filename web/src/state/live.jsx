import { createContext, useContext, useEffect, useRef, useState } from "react";
import { nextSession } from "../data.js";
import { useData } from "./data.jsx";
import { useToast } from "./toast.jsx";

const IDLE = { state: "idle", sec: 0, breakLeft: 0 };
const TICK_MS = 1000;

const LiveCtx = createContext(null);
export const useLive = () => useContext(LiveCtx);

export function LiveProvider({ children }) {
  const { refresh } = useData();
  const { toast } = useToast();
  const [recording, setRecording] = useState(IDLE);

  const resumeRecording = () => setRecording(prev => ({ ...prev, state: "rec", breakLeft: 0 }));

  useEffect(() => {
    if (recording.state === "idle") return;
    const tick = prev => {
      if (prev.state === "rec") return { ...prev, sec: prev.sec + 1 };
      if (prev.state === "break") return prev.breakLeft > 1 ? { ...prev, breakLeft: prev.breakLeft - 1 } : { ...prev, state: "rec", breakLeft: 0 };
      return prev;
    };
    const timer = setInterval(() => setRecording(tick), TICK_MS);
    return () => clearInterval(timer);
  }, [recording.state]);

  const prevState = useRef(recording.state);
  useEffect(() => {
    if (prevState.current === "break" && recording.state === "rec") toast("녹화를 다시 시작했습니다");
    prevState.current = recording.state;
  }, [recording.state, toast]);

  const startClass = course => {
    const session = nextSession(course);
    if (session.status === "수업 중") setRecording(prev => ({ ...prev, state: "rec" }));
    else {
      session.status = "수업 중";
      session.rec = "녹화 중";
      setRecording({ ...IDLE, state: "rec" });
    }
    refresh();
  };

  const endClass = course => {
    const session = nextSession(course);
    course.students.forEach(name => { session.att[name] ||= "결석"; });
    session.status = "완료";
    session.rec = "게시됨";
    setRecording(IDLE);
    refresh();
    toast(`${session.no}회차 수업을 마쳤습니다. 녹화본이 게시됐습니다`);
  };

  const stopRecording = () => setRecording(IDLE);

  return <LiveCtx value={{ recording, setRecording, resumeRecording, startClass, endClass, stopRecording }}>{children}</LiveCtx>;
}
