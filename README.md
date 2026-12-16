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

## 테스트

테스트는 [Vitest](https://vitest.dev/guide/)로 합니다. 기능을 만들거나 버그를 고칠 때는 실패하는 테스트를 먼저 쓰고, 그 테스트를 통과시키는 코드를 씁니다.

```
npm test
```

파일을 저장할 때마다 테스트가 다시 돌아갑니다. 한 번만 돌리려면 `npm test -- run` 을 씁니다.
테스트 파일은 대상 파일 옆에 `이름.test.js` 로 둡니다. 예: `web/src/data.js` → `web/src/data.test.js`.
화면 계산은 컴포넌트 안에 두지 말고 `data.js` 같은 함수로 빼야 테스트할 수 있습니다.
