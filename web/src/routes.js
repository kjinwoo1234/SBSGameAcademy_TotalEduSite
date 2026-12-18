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

const classPages = tabs => Object.fromEntries(tabs.map(t => [t, ClassPage]));
const CLASS_PAGES = classPages(CLASS_TABS);
const CLASS_HOME_PAGES = classPages(CLASS_TABS.filter(t => t !== PageName.ATTENDANCE));
export const ROUTES = {
  student: { [PageName.HOME]: StudentDash, [PageName.CLASS_HOME]: ClassHome, ...CLASS_HOME_PAGES },
  teacher: { [PageName.HOME]: TeacherDash, [PageName.CLASS_HOME]: ClassHome, ...CLASS_HOME_PAGES },
  mentor: { [PageName.HOME]: MentorHome, ...CLASS_PAGES },
  branch: { [PageName.HOME]: BranchClasses, [PageName.ACCOUNTS]: BranchAccounts, ...CLASS_PAGES },
  hq: { [PageName.HOME]: HqHome },
};

const CLASS_PAGE_NAMES = [PageName.CLASS_HOME, ...CLASS_TABS];
export const PUBLIC_CLASS_TABS = [PageName.CLASS_HOME, ...CLASS_TABS.filter(t => t !== PageName.ATTENDANCE)];
export const isClassPage = page => CLASS_PAGE_NAMES.includes(page);

export const lessonListPage = role => role ? PageName.LANDING : PageName.HOME;

export function accessiblePages(role) {
  if (!role) return [PageName.HOME];
  const memberPages = Object.keys(ROUTES[role]).filter(p => !DASH_ROLES.includes(role) || !isClassPage(p));
  return [...memberPages, PageName.LANDING];
}

export function classSubPages(role) {
  return DASH_ROLES.includes(role) ? Object.keys(ROUTES[role]).filter(isClassPage) : [];
}
