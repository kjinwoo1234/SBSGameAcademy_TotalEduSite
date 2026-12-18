# web

학생, 강사, 멘토, 지점 관리자, 본사가 쓰는 수업 사이트 화면입니다. React + Vite로 만듭니다.

로그인과 시간표는 `server` 에서 받습니다. 그 밖의 데이터는 브라우저 메모리에만 있어 새로고침하면 빈 상태로 돌아갑니다.

## 실행

저장소 루트에서 실행합니다.

```
npm install
npm run dev
```

`npm run build` 를 실행하면 `web/dist/` 에 빌드 결과가 생깁니다.

## 구조

- `src/main.jsx`: 시작점
- `src/App.jsx`: 역할별 화면 목록과 화면 전환
- `src/pages/`: 화면별 컴포넌트
- `src/data.js`: 데이터 형태와 계산
