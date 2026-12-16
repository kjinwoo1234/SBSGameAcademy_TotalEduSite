import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// 빌드 결과를 어느 경로에 올려도 열리도록 상대 경로로 빌드한다
export default defineConfig({
  plugins: [react()],
  base: "./",
});
