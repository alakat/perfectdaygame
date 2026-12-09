// Ola 4: textos de los avisos de La Senda a la vista. TC-1121 (A-17, marcha) y TC-1122 (A-19, relevo).
import { describe, expect, it } from "vitest";
import {
  createRun,
  effectiveConfig,
  previewMarch,
  type Pendiente,
  type RunState,
  type SendaCtx,
} from "@perfectday/senda";
import { sendaContext } from "../src/game/senda/context";
import { textosAvisosMarcha } from "../src/game/senda/avisosMarcha";
import { explicacionesCabecera } from "../src/game/senda/recursos";
import { textosRelevo } from "../src/game/senda/relevo";

function contexto(): SendaCtx {
  const r = sendaContext();
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx;
}
const ctx = contexto();
const config = effectiveConfig(ctx, 0);
const dia = config.reloj.franjas.length * config.reloj.tramosPorFranja;

function nueva(): RunState {
  const r = createRun(ctx, { seed: 5, companyId: "guardia", muertePermanente: true });
  if (!r.ok) throw new Error(r.code);
  return r.run;
}

describe("TC-1121 avisos de la marcha (A-17)", () => {
  it("TC-1121 un día perfecto que se cierra por el camino dice cuántas provisiones da", () => {
    const dp = config.reloj.diaPerfecto;
    const run = {
      ...nueva(),
      reloj: dia - 1,
      ultimaAcampada: dia - 1,
      diaEnCurso: { dia: 1, batallas: dp.batallas, bajas: 0 },
    };
    const t = textosAvisosMarcha(config, previewMarch(ctx, run, 2));
    expect(t.cierres).toHaveLength(1);
    expect(t.cierres[0]?.perfecto).toBe(true);
    expect(t.cierres[0]?.texto).toContain(`+${dp.provisiones} provisiones`);
  });

  it("TC-1121 un día que no será perfecto dice por qué, con las cifras de la configuración", () => {
    const dp = config.reloj.diaPerfecto;
    const run = { ...nueva(), reloj: dia - 1, ultimaAcampada: dia - 1 };
    const t = textosAvisosMarcha(config, previewMarch(ctx, run, 2));
    expect(t.cierres[0]?.perfecto).toBe(false);
    expect(t.cierres[0]?.texto).toContain(`0 de ${dp.batallas}`);
    expect(t.cierres[0]?.texto).toContain("no será perfecto");
  });

  it("TC-1121 la vigilia se anuncia con sus tramos y el nombre de su aflicción", () => {
    const v = config.reloj.vigilia;
    const run = { ...nueva(), reloj: 0, ultimaAcampada: -v.tramos + 1 };
    const t = textosAvisosMarcha(config, previewMarch(ctx, run, 2));
    expect(t.vigilia).toContain(`más de ${v.tramos} tramos`);
    const afl = config.aflicciones.lista.find((a) => a.id === v.afliccion);
    if (afl) expect(t.vigilia).toContain(afl.name.toLowerCase());
  });

  it("TC-1121 [alternativo] una marcha corta a media mañana no avisa de nada", () => {
    const t = textosAvisosMarcha(config, previewMarch(ctx, nueva(), 1));
    expect(t).toEqual({ cierres: [], vigilia: null });
  });

  it("TC-1121 la cabecera explica el día perfecto con las cifras de la configuración (A-18)", () => {
    const ex = explicacionesCabecera(config).diaPerfecto;
    expect(ex.que).toContain(String(config.reloj.diaPerfecto.batallas));
    expect(ex.sirve).toContain(String(config.reloj.diaPerfecto.provisiones));
  });
});

describe("TC-1122 relevo entre asaltos (A-19)", () => {
  type Despliegue = Extract<Pendiente, { fase: "despliegue" }>;
  const despliegue = (run: RunState, cambios: Partial<Despliegue>): Despliegue =>
    ({
      fase: "despliegue",
      paradaId: "x",
      tipo: "jefe",
      mapId: "m",
      rival: { name: "La Hechicera" },
      modificador: null,
      reloj: run.reloj,
      luz: "dia",
      ajustes: {},
      ajustesRival: [],
      plazas: 3,
      maximo: 3,
      malheridas: [],
      asalto: 2,
      asaltos: 3,
      bloqueadas: [],
      participantes: [],
      utPrevias: 0,
      pvRival: null,
      ...cambios,
    }) as unknown as Despliegue;

  it("TC-1122 dice que la parada sigue, cuántos asaltos quedan y qué se arrastra", () => {
    const base = nueva();
    const [a, b] = base.compania;
    if (!a || !b) throw new Error("compañía corta");
    const run = { ...base, compania: [{ ...a, pv: 1 }, ...base.compania.slice(1)] };
    const t = textosRelevo(
      ctx,
      run,
      despliegue(run, { bloqueadas: [b.key], participantes: [a.key, b.key], pvRival: { "0": 3 } }),
    );
    expect(t?.titulo).toBe("Asalto 2 de 3: la parada sigue");
    expect(t?.sigue).toContain("La Hechicera aún no ha caído");
    expect(t?.sigue).toContain("2 asaltos");
    const ids = t?.arrastra.map((x) => x.id);
    expect(ids).toEqual(["pv", "caidas", "rival", "participantes"]);
    expect(t?.arrastra[0]?.texto).toContain(`${a.nombre} 1/`);
    expect(t?.arrastra[1]?.texto).toContain(b.nombre);
    expect(t?.premio).toContain("último asalto");
  });

  it("TC-1122 en el último asalto avisa de que al ganarlo se cobra todo", () => {
    const run = nueva();
    const t = textosRelevo(ctx, run, despliegue(run, { asalto: 3, asaltos: 3 }));
    expect(t?.sigue).toContain("este asalto");
    expect(t?.premio).toContain("Es el último asalto");
    expect(t?.arrastra.map((x) => x.id)).toEqual(["pv"]);
  });

  it("TC-1122 [alternativo] en el primer asalto no hay relevo", () => {
    const run = nueva();
    expect(textosRelevo(ctx, run, despliegue(run, { asalto: 1 }))).toBeNull();
  });
});
