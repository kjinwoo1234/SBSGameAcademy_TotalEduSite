# web

학생, 강사, 멘토, 지점 관리자, 본사가 쓰는 수업 사이트 화면입니다. React + Vite로 만듭니다.

로그인, 시간표, 커리큘럼 회차 주제는 `server` 에서 받고, 강사가 고친 주제는 `server` 에 저장합니다. 그 밖의 데이터는 브라우저 메모리에만 있어 새로고침하면 빈 상태로 돌아갑니다.

## 실행

저장소 루트에서 실행합니다.

```
npm install
npm run dev
```

`npm run build` 를 실행하면 `web/dist/` 에 빌드 결과가 생깁니다.

## 구조

- `src/main.jsx`: 시작점
- `src/App.jsx`: 상태 묶기와 첫 화면
- `src/routes.js`: 역할별로 보여 줄 화면 목록
- `src/pages/`: 화면별 컴포넌트
- `src/layout/`, `src/components/`, `src/modals/`: 헤더, 카드, 팝업 같은 공용 화면 조각
- `src/state/`: 데이터, 화면 이동, 수업 진행, 팝업, 알림을 나눠 주는 React 상태
- `src/api.js`: `server` 호출
- `src/data.js`, `src/timetable.js`: 데이터 형태와 계산
