# SBS게임아카데미 전 지점 수업 사이트

## 문서

기획서는 [_documentation](_documentation/README.md) 에 둡니다.

## 폴더

| 폴더 | 내용 |
|---|---|
| [web](web/README.md) | 사이트 화면 (React + Vite) |
| [server](server/README.md) | 백엔드 (Node + Hono) |
| [_documentation](_documentation/README.md) | 문서 목차 |

`package.json` 의 npm workspaces로 `web` 과 `server` 를 묶습니다.

## 개발

Node.js LTS가 필요합니다. 명령은 모두 저장소 루트에서 실행합니다.

```
npm install
```

`server/.env.sample` 을 `server/.env` 로 복사해 값을 채운 뒤, 터미널 두 개에서 서버와 화면을 따로 띄웁니다.

```
npm run server
```

```
npm run dev
```

서버는 8787 포트에서 돌고, 화면 개발 서버는 `/api` 요청을 이 포트로 넘깁니다.

`npm run build` 를 실행하면 `web/dist/` 에 빌드 결과가 생깁니다.

## 테스트

기능을 만들거나 버그를 고칠 때는 실패하는 테스트를 먼저 쓰고, 그 테스트를 통과시키는 코드를 씁니다.

```
npm test
```

`web` 은 [Vitest](https://vitest.dev/guide/)로, `server` 는 Node 내장 테스트(`node --test`)로 한 번씩 돌립니다. 화면 테스트를 저장할 때마다 다시 돌리려면 `npm run test -w web` 을 씁니다.
테스트 파일은 대상 파일 옆에 `이름.test.js` 로 둡니다. 예: `web/src/data.js` → `web/src/data.test.js`.
화면 계산은 컴포넌트 안에 두지 말고 `data.js` 같은 함수로 빼야 테스트할 수 있습니다.

## 린트

```
npm run lint
```

`web` 코드를 ESLint로 검사합니다. 코드에 주석은 쓰지 않습니다.
