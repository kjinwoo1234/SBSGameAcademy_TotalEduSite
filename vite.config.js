import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages는 /SBSGameAcademy_TotalEduSite/ 아래에 올라가므로 상대 경로로 빌드한다
export default defineConfig({
  plugins: [react()],
  base: "./",
});
