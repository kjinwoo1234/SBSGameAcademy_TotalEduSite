import { findCourse, myClasses } from "../data.js";
import { isClassPage, lessonListPage, ROUTES } from "../routes.js";
import { PageName } from "../pageName.js";
import { Header } from "./Header.jsx";
import { Stage } from "./Stage.jsx";
import { LandingPage } from "../pages/landing/Landing.jsx";
import { LoginPage } from "../pages/landing/Login.jsx";
import { LessonPage } from "../pages/landing/LessonPage.jsx";
import { useData } from "../state/data.jsx";
import { useNav } from "../state/nav.jsx";

const PUBLIC_PAGES = [PageName.LANDING, PageName.LESSON];

export function Screen() {
  const { me } = useData();
  const { route } = useNav();
  return me && !PUBLIC_PAGES.includes(route.page) ? <MemberScreen /> : <PublicScreen />;
}

function PublicBody({ route, login }) {
  if (login) return <LoginPage />;
  return route.page === PageName.LESSON && route.lesson ? <LessonPage lesson={route.lesson} tab={route.lessonTab} /> : <LandingPage />;
}

function PublicScreen() {
  const { me } = useData();
  const { route } = useNav();
  const login = !me && route.page === PageName.LOGIN;
  return (
    <>
      <Header page={login ? PageName.LOGIN : lessonListPage(me?.role)} />
      <PublicBody route={route} login={login} />
    </>
  );
}

function MemberScreen() {
  const { db, me } = useData();
  const { route } = useNav();
  const page = ROUTES[me.role][route.page] ? route.page : PageName.HOME;
  const PageBody = ROUTES[me.role][page];
  const course = findCourse(db, route.classId) || myClasses(db)[0];
  return (
    <>
      <Header page={page} />
      {course && isClassPage(page) && <Stage course={course} page={page} />}
      <main className="wrap"><PageBody course={course} page={page} /></main>
    </>
  );
}
