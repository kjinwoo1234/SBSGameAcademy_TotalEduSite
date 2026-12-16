# SBS게임아카데미 전 지점 수업 사이트

SBS게임아카데미 16개 지점이 각자 반을 운영하면서 출결, 과제, 질문, 진도, 커리큘럼, 수업 녹화본을 한 사이트에서 관리하는 수업 플랫폼입니다.
본사는 같은 사이트에서 전 지점 현황을 모아 봅니다.

## 문서

[_documentation](_documentation/README.md) 에서 제안서, 기획서를 비롯한 각종 문서의 링크를 확인할 수 있습니다.

## 폴더

| 폴더 | 내용 |
|---|---|
| [web](web/README.md) | 사이트 화면 (React + Vite) |
| [server](server/README.md) | 백엔드 |
| [_documentation](_documentation/README.md) | 문서 목차 |

`package.json` 의 npm workspaces로 폴더들을 묶습니다.

## 개발

Node.js LTS가 필요합니다. 저장소 루트에서 실행합니다.

```
npm install
npm run dev
```

`npm run build` 를 실행하면 `web/dist/` 에 빌드 결과가 생깁니다.
