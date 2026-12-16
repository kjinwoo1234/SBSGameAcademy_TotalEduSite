import { createContext, useContext, useReducer, useState } from "react";
import { emptyDb, currentUser } from "../data.js";

const DataCtx = createContext(null);
export const useData = () => useContext(DataCtx);

export function DataProvider({ children }) {
  const [db] = useState(emptyDb);
  const [, refresh] = useReducer(x => x + 1, 0);
  return <DataCtx value={{ db, me: currentUser(db), refresh }}>{children}</DataCtx>;
}
