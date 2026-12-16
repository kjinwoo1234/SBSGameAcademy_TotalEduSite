import { createContext, useContext, useState } from "react";
import { DASH_ROLES } from "../data.js";
import { useData } from "./data.jsx";
import { PageName } from "../pageName.js";

const NavCtx = createContext(null);
export const useNav = () => useContext(NavCtx);

const START = { page: PageName.HOME, classId: null, filter: "전체" };

export function NavProvider({ children }) {
  const { me } = useData();
  const [route, setRouteState] = useState(START);
  const setRoute = patch => setRouteState(old => ({ ...old, ...patch }));
  const goTo = page => setRoute({ page });
  const openClass = id => setRoute({ classId: id, page: DASH_ROLES.includes(me.role) ? PageName.CLASS_HOME : PageName.CURRICULUM });
  return <NavCtx value={{ route, setRoute, goTo, openClass }}>{children}</NavCtx>;
}
