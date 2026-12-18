import { createContext, useContext, useReducer, useState } from "react";
import { emptyDb, currentUser, signIn } from "../data.js";

const DataCtx = createContext(null);
export const useData = () => useContext(DataCtx);

export function DataProvider({ user, children }) {
  const [db] = useState(() => {
    const fresh = emptyDb();
    if (user) signIn(fresh, user);
    return fresh;
  });
  const [, refresh] = useReducer(x => x + 1, 0);
  return <DataCtx value={{ db, me: currentUser(db), refresh }}>{children}</DataCtx>;
}
