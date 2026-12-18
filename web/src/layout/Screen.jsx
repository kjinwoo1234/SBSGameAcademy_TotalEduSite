import { findCourse, myClasses } from "../data.js";
import { isClassPage, ROUTES } from "../routes.js";
import { PageName } from "../pageName.js";
import { Header } from "./Header.jsx";
import { Stage } from "./Stage.jsx";
import { LandingPage } from "../pages/landing/Landing.jsx";
import { LoginPage } from "../pages/landing/Login.jsx";
import { useData } from "../state/data.jsx";
import { useNav } from "../state/nav.jsx";

export function Screen() {
  const { me } = useData();
  const { route } = useNav();
  return me && route.page !== PageName.LANDING ? <MemberScreen /> : <PublicScreen />;
}

function PublicScreen() {
  const { me } = useData();
  const { route } = useNav();
  const login = !me && route.page === PageName.LOGIN;
  return (
    <>
      <Header page={login ? PageName.LOGIN : PageName.LANDING} />
      {login ? <LoginPage /> : <LandingPage />}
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
