import { createRoot } from "react-dom/client";
import Home from "./home";
import "./globals.css";
const code = new URL(location.href).searchParams.get("convite") || "";
createRoot(document.getElementById("root")!).render(
  <Home invite={/^[0-9a-f]{32}$/.test(code) ? code : ""} />,
);
