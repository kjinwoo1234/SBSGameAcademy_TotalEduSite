# SBS게임아카데미 전 지점 수업 사이트

SBS게임아카데미 16개 지점이 각자 반을 운영하면서 출결, 과제, 질문, 진도, 커리큘럼, 수업 녹화본을 한 사이트에서 관리하는 수업 플랫폼입니다.
본사는 같은 사이트에서 전 지점 현황을 모아 봅니다.

## 프로토타입

[public/prototype.html](public/prototype.html) 을 브라우저로 열거나 [GitHub Pages](https://kjinwoo1234.github.io/SBSGameAcademy_TotalEduSite/prototype.html) 에 들어가면 서버 없이 화면을 볼 수 있습니다. 가짜 계정으로 로그인해 학생 등록, 반 만들기, 수업 시작·출석·종료를 해 볼 수 있고, 데이터는 그 브라우저에만 저장됩니다.

## 개발

React + Vite 프로젝트입니다. Node.js LTS가 필요합니다.

```
npm install
npm run dev
```

`main` 에 push하면 GitHub Actions가 빌드해 GitHub Pages에 올립니다. 프로토타입은 `public/` 에 있어 빌드 결과에 그대로 들어갑니다.
