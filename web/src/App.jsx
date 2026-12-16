import { DataProvider } from "./state/data.jsx";
import { ToastProvider } from "./state/toast.jsx";
import { NavProvider } from "./state/nav.jsx";
import { LiveProvider } from "./state/live.jsx";
import { ModalProvider } from "./state/modal.jsx";
import { Screen } from "./layout/Screen.jsx";


function Provider({ children }) {
  return (
    <DataProvider>
      <ToastProvider>
        <NavProvider>
          <LiveProvider>
            <ModalProvider>
              {children}
            </ModalProvider>
          </LiveProvider>
        </NavProvider>
      </ToastProvider>
    </DataProvider>
  );
}

export default function App() {
  return (
    <Provider>
      <Screen />
    </Provider>
  );
}
