import { serve } from "@hono/node-server";
import { app } from "./app.js";

const DEFAULT_PORT = 8787;  // web 개발 서버가 /api를 이 포트로 넘긴다 (web/vite.config.js)
const port = Number(process.env.PORT) || DEFAULT_PORT;
serve({ fetch: app.fetch, port }, info => console.log(`server: http://localhost:${info.port}`));
