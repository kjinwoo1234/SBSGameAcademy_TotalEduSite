import { serve } from "@hono/node-server";
import { fileURLToPath } from "node:url";
import { app, loadTimetable, loadTopics } from "./app.js";

const TIMETABLE_FILE = fileURLToPath(new URL("../data/timetable.json", import.meta.url));
const TOPICS_FILE = fileURLToPath(new URL("../data/topics.json", import.meta.url));
const DEFAULT_PORT = 8787;  // web 개발 서버가 /api를 이 포트로 넘긴다 (web/vite.config.js)
const port = Number(process.env.PORT) || DEFAULT_PORT;
await loadTimetable(TIMETABLE_FILE);
await loadTopics(TOPICS_FILE);
serve({ fetch: app.fetch, port }, info => console.log(`server: http://localhost:${info.port}`));
