import { ClassHome } from "./pages/class/ClassHome.jsx";
import { CLASS_TABS, ClassPage } from "./pages/class/ClassPage.jsx";
import { StudentDash } from "./pages/dash/StudentDash.jsx";
import { TeacherDash } from "./pages/dash/TeacherDash.jsx";
import { MentorHome } from "./pages/staff/MentorHome.jsx";
import { BranchClasses } from "./pages/staff/BranchClasses.jsx";
import { BranchAccounts } from "./pages/staff/BranchAccounts.jsx";
import { HqHome } from "./pages/staff/HqHome.jsx";
import { DASH_ROLES } from "./data.js";
import { PageName } from "./pageName.js";

const CLASS_PAGES = Object.fromEntries(CLASS_TABS.map(t => [t, ClassPage]));
export const ROUTES = {
  student: { [PageName.HOME]: StudentDash, [PageName.CLASS_HOME]: ClassHome, ...CLASS_PAGES },
  teacher: { [PageName.HOME]: TeacherDash, [PageName.CLASS_HOME]: ClassHome, ...CLASS_PAGES },
  mentor: { [PageName.HOME]: MentorHome, ...CLASS_PAGES },
  branch: { [PageName.HOME]: BranchClasses, [PageName.ACCOUNTS]: BranchAccounts, ...CLASS_PAGES },
  hq: { [PageName.HOME]: HqHome },
};

const OUTSIDE_CLASS = [PageName.HOME, PageName.LANDING];

export function accessiblePages(role, page) {
  if (!role) return [PageName.LANDING];
  const memberPages = DASH_ROLES.includes(role) && OUTSIDE_CLASS.includes(page) ? [PageName.HOME] : Object.keys(ROUTES[role]);
  return [...memberPages, PageName.LANDING];
}
