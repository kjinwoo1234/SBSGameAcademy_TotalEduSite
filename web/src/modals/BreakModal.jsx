import { SEC_PER_MIN } from "../data.js";
import { useToast } from "../state/toast.jsx";
import { useLive } from "../state/live.jsx";

const BREAK_CHOICES_MIN = [5, 10, 15, 20];

export function BreakModal({ close }) {
  const { toast } = useToast();
  const { setRecording } = useLive();
  const take = min => { close(); setRecording(prev => ({ ...prev, state: "break", breakLeft: min * SEC_PER_MIN })); toast(`${min}분 쉬는 시간을 시작했습니다`); };
  return (
    <div className="mbox" role="dialog" aria-modal="true" aria-labelledby="mt"><h3 id="mt">몇 분 쉴까요?</h3>
      <p className="meta flush">쉬는 동안 녹화를 멈추고, 시간이 끝나면 녹화를 저절로 다시 시작합니다. 먼저 돌아오면 [지금 재개]를 누르세요.</p>
      <div className="row">{BREAK_CHOICES_MIN.map(minutes => <button key={minutes} className="btn" onClick={() => take(minutes)}><span className="num">{minutes}</span>분</button>)}</div>
      <div className="row end"><button className="btn" onClick={close}>취소</button></div>
    </div>
  );
}
