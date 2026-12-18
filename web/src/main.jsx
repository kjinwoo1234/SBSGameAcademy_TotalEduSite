import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App.jsx";
import { api } from "./api.js";
import "./index.css";

const user = await api("me").catch(() => null);

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <App user={user} />
  </StrictMode>
);
