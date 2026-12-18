import { describe, expect, it } from "vitest";
import { accessiblePages } from "./routes.js";

describe("accessiblePages", () => {
  it("로그인 전에는 수업 현황만 보인다", () => {
    expect(accessiblePages(undefined, "로그인")).toEqual(["수업 현황"]);
  });
  it("로그인 뒤에도 수업 현황이 맨 끝에 보인다", () => {
    expect(accessiblePages("hq", "홈")).toEqual(["홈", "수업 현황"]);
    expect(accessiblePages("branch", "홈")).toEqual(["홈", "계정", "커리큘럼", "공지", "과제", "질문", "녹화본", "출결", "수업 현황"]);
  });
  it("학생은 반을 고르기 전에는 반 탭 없이 홈과 수업 현황만 보인다", () => {
    expect(accessiblePages("student", "홈")).toEqual(["홈", "수업 현황"]);
    expect(accessiblePages("student", "수업 현황")).toEqual(["홈", "수업 현황"]);
  });
  it("학생이 반에 들어가면 반 탭이 보인다", () => {
    expect(accessiblePages("student", "커리큘럼")).toContain("수업 홈");
  });
});
