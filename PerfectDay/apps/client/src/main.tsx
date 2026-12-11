import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./ui/App";
import { esRutaCronica } from "./game/senda/cronicaWeb";
import "./ui/styles.css";
import "./ui/f3.css";
import "./ui/f4.css";
import "./ui/ola1-competir.css";
import "./ui/ola1-tablero.css";
import "./ui/ola1-reto.css";
import "./ui/ola2-pronostico.css";
import "./ui/ola2-aprender.css";
import "./ui/ola2-puzles.css"; // DEC-050
import "./ui/senda.css"; // DEC-054
import "./ui/tokens.css"; // DEC-075
import "./ui/base/base.css"; // DEC-075, DEC-078
import "./ui/combate/combate.css"; // DEC-077 (carril U)
import "./ui/cartucho/cartucho.css"; // EXP-CARTUCHO (DEC-086): tema por defecto de la rama experimental
import "./ui/combate/cartucho-combate.css"; // EXP-CARTUCHO: combate sobre el tablero isométrico
import "./ui/combate/ola1-combate.css"; // D-6, D-8, P-11: previsión en la barra de vida y bocadillo sencillo
import "./ui/combate/ola3-combate.css"; // D-5, A-01, A-09: intención enemiga, parte del turno rival y peligro
import "./ui/combate/cola-turnos.css"; // P-14 (DEC-102): la línea de tiempo como cola de turnos
import "./ui/combate/ola5-combate.css"; // DEC-121: la batalla de La Senda cabe a 960×640
import "./ui/combate/ola6-combate.css"; // Ola 6: participación, terrenos, recompensa y riesgo de muerte
import "./ui/cartucho/cartucho-pantallas-c.css"; // EXP-CARTUCHO carril C: portada, compañía, botín, ascenso, reliquias y fin

const root = document.getElementById("root");
if (!root) throw new Error("falta #root");
// Ola 4, P-12 (DEC-111 propuesta): `/cronica#v1.…` es la web de la crónica de una senda, sin la aplicación alrededor.
const CronicaWeb = lazy(() =>
  import("./ui/senda/CronicaWeb").then((m) => ({ default: m.CronicaWeb })),
);
createRoot(root).render(
  <StrictMode>
    {esRutaCronica(window.location.pathname) ? (
      <Suspense fallback={null}>
        <CronicaWeb />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
);
