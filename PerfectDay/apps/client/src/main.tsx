import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import "./ui/styles.css";
import "./ui/f3.css";
import "./ui/f4.css";
import "./ui/ola1-competir.css";
import "./ui/ola1-tablero.css";
import "./ui/ola1-reto.css";
import "./ui/ola2-pronostico.css";
import "./ui/ola2-aprender.css";

const root = document.getElementById("root");
if (!root) throw new Error("falta #root");
createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
