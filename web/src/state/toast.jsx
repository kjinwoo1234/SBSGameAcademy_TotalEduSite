import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";

const TOAST_MS = 2200;
const ToastCtx = createContext(null);
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }) {
  const [msg, setMsg] = useState({ text: "", on: false });
  const timer = useRef();
  const toast = useCallback(text => {
    setMsg({ text, on: true });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(prev => ({ ...prev, on: false })), TOAST_MS);
  }, []);
  const value = useMemo(() => ({ toast }), [toast]);
  return (
    <ToastCtx value={value}>
      {children}
      <div className={`toast ${msg.on ? "on" : ""}`} role="status">{msg.text}</div>
    </ToastCtx>
  );
}
