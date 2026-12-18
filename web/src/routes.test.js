import { describe, expect, it } from "vitest";
import { accessiblePages, classSubPages, lessonListPage, PUBLIC_CLASS_TABS } from "./routes.js";

describe("accessiblePages", () => {
  it("로그인 전에는 홈만 보인다", () => {
    expect(accessiblePages(undefined)).toEqual(["홈"]);
  });
  it("로그인 뒤에도 수업이 맨 끝에 보인다", () => {
    expect(accessiblePages("hq")).toEqual(["홈", "수업"]);
    expect(accessiblePages("branch")).toEqual(["홈", "계정", "커리큘럼", "공지", "과제", "질문", "녹화본", "출결", "수업"]);
  });
  it("학생 주 메뉴에는 반 탭 없이 홈과 수업만 보인다", () => {
    expect(accessiblePages("student")).toEqual(["홈", "수업"]);
    expect(accessiblePages("teacher")).toEqual(["홈", "수업"]);
  });
});

describe("classSubPages", () => {
  it("학생과 강사는 반 탭을 하위 메뉴로 보고, 출결은 탭 대신 수업 홈에서 본다", () => {
    expect(classSubPages("student")).toEqual(["수업 홈", "커리큘럼", "공지", "과제", "질문", "녹화본"]);
    expect(classSubPages("teacher")).toEqual(["수업 홈", "커리큘럼", "공지", "과제", "질문", "녹화본"]);
  });
  it("지점과 멘토는 하위 메뉴가 없다", () => {
    expect(classSubPages("branch")).toEqual([]);
    expect(classSubPages("mentor")).toEqual([]);
  });
});

describe("lessonListPage", () => {
  it("로그인 전에는 홈에서, 로그인 뒤에는 수업 탭에서 수업 목록을 본다", () => {
    expect(lessonListPage(undefined)).toBe("홈");
    expect(lessonListPage("teacher")).toBe("수업");
  });
});

describe("PUBLIC_CLASS_TABS", () => {
  it("담당 수업이 아닌 수업 페이지는 출결 없이 반 탭을 보여 준다", () => {
    expect(PUBLIC_CLASS_TABS).toEqual(["수업 홈", "커리큘럼", "공지", "과제", "질문", "녹화본"]);
  });
});
