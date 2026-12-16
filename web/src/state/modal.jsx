import { createContext, useCallback, useContext, useMemo, useState } from "react";
import { ModalHost } from "../modals/ModalHost.jsx";

const ModalCtx = createContext(null);
export const useModal = () => useContext(ModalCtx);

export function ModalProvider({ children }) {
  const [modal, setModal] = useState(null);
  const value = useMemo(() => ({ setModal }), []);
  const close = useCallback(() => setModal(null), []);
  return (
    <ModalCtx value={value}>
      {children}
      <ModalHost modal={modal} close={close} />
    </ModalCtx>
  );
}
