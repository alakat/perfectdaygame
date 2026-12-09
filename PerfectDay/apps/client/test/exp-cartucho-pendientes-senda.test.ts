// Pendientes P-05, P-07 y P-10 de la prueba del Cartucho isométrico (TC-939, unitario): texto de «Aguante ante un rival
// tipo» con las cifras del núcleo, explicaciones de los recursos de la cabecera con las cifras de la configuración y
// colocación de los popups dentro de la ventana (1280×720 y 1366×768).
import { describe, expect, it } from "vitest";
import {
  createRun,
  effectiveConfig,
  lightAt,
  runCatalog,
  typicalRival,
  unitAttrs,
  unitMaxPv,
  type SendaCtx,
} from "@perfectday/senda";
import { sendaContext } from "../src/game/senda/context";
import { serAcertada, textoAguante } from "../src/game/senda/ficha";
import { explicacionesCabecera, RECURSOS_CABECERA } from "../src/game/senda/recursos";
import { colocarJunto, type CajaFlotante } from "../src/ui/senda/flotante";

function contexto(): SendaCtx {
  const r = sendaContext();
  if (!r.ok) throw new Error(r.errors.join("; "));
  return r.ctx;
}

describe("P-05 Aguante ante un rival tipo", () => {
  const ctx = contexto();
  const r = createRun(ctx, { seed: 20261119, companyId: "guardia" });
  if (!r.ok) throw new Error(r.message);
  const run = r.run;
  const cat = runCatalog(ctx, run, lightAt(effectiveConfig(ctx, run.ascension), run.reloj));
  const rival = typicalRival(ctx);

  it("TC-939 las cifras son las del núcleo, en PV enteros (escala ×100) y sobre los mismos PV máximos de la unidad", () => {
    for (const u of run.compania) {
      const attrs = unitAttrs(ctx, run, u.key);
      const max = unitMaxPv(ctx, run, u.key);
      const s = serAcertada(cat, rival, attrs);
      if (!s) throw new Error("el rival tipo no tiene arma");
      // Los PV de la unidad y el daño están en la misma escala: VIT × damageScale.
      expect(max).toBe(attrs.VIT * ctx.catalog.rules.damageScale);
      expect(s.danio.targetPv).toBe(max);
      // K es la división de datos ya dados (PV máximos entre daño medio), no una regla nueva.
      expect(s.danio.hitsToKill).toBe(Math.ceil(max / s.danio.expected));
      // Con las reglas de impacto (DEC-006) el golpe de arma siempre quita algo: el acierto es el 100 %.
      expect(s.acierto).toBe(1);
      expect(s.danio.min).toBeGreaterThan(0);
    }
  });

  it("TC-939 el texto dice quién golpea, con qué, el acierto, el daño sobre los PV máximos y los golpes para derribarla", () => {
    const t = textoAguante(
      rival,
      { arma: { name: "Espada" }, danio: { expected: 378.2, hitsToKill: 3 }, acierto: 1 },
      900,
      true,
    );
    // Ola 3.1: con acierto seguro (sin tirada) ya no se dice «el 100 % de las veces»; con tirada, sí.
    expect(t).toBe(
      `Un ${rival.unit.name} enemigo de rango 1 con Espada le quitaría de media 378 de sus 900 PV por golpe (unos 3 golpes para derribarla).`,
    );
    const conTirada = textoAguante(
      rival,
      { arma: { name: "Espada" }, danio: { expected: 378.2, hitsToKill: 3 }, acierto: 0.75 },
      900,
      true,
    );
    expect(conTirada).toContain("acertaría a esta unidad el 75 % de las veces y le quitaría");
  });

  it("TC-939 [alternativo] si el daño medio supera sus PV, lo dice: la derribaría de un solo golpe", () => {
    const t = textoAguante(
      rival,
      { arma: { name: "Espada" }, danio: { expected: 504.1, hitsToKill: 1 }, acierto: 1 },
      300,
      true,
    );
    expect(t).toContain("le quitaría de media 504 PV por golpe, más que sus 300 PV");
    expect(t).toContain("la derribaría de un solo golpe");
    expect(t).not.toContain("de sus 300 PV por golpe");
  });

  it("TC-939 [alternativo] sin daño, y en la ficha de un rival (sin «enemigo»)", () => {
    const t = textoAguante(
      rival,
      { arma: { name: "Espada" }, danio: { expected: 0, hitsToKill: null }, acierto: 0 },
      300,
      false,
    );
    expect(t).toBe(`Un ${rival.unit.name} de rango 1 con Espada no le haría daño.`);
  });
});

describe("P-07 explicación de los recursos de la cabecera", () => {
  const ctx = contexto();
  const config = ctx.config;
  const ex = explicacionesCabecera(config);

  it("TC-939 cada recurso tiene título, qué es, para qué sirve y cómo cambia", () => {
    for (const id of RECURSOS_CABECERA) {
      const e = ex[id];
      expect(e.titulo.length, id).toBeGreaterThan(2);
      for (const campo of [e.que, e.sirve, e.cambia]) {
        expect(campo.length, id).toBeGreaterThan(20);
        expect(campo.trim().endsWith("."), `${id}: ${campo}`).toBe(true);
      }
    }
  });

  it("TC-939 las cifras salen de la configuración (vigilia, recargo, plazas, día perfecto, muerte permanente)", () => {
    const r = config.reloj;
    expect(ex.sinAcampar.que).toContain(`${r.vigilia.tramos} tramos`);
    expect(ex.vigilia.que).toContain(`${r.vigilia.tramos} tramos`);
    expect(ex.plazo.cambia).toContain(`${r.recargo.tramosPorUnidad} tramos`);
    expect(ex.plazo.cambia).toContain(`hasta ${r.recargo.maxUnidades} refuerzo`);
    expect(ex.plazas.que).toContain(String(config.compania.plazasMax));
    expect(ex.plazas.cambia).toContain(`Se empieza con ${config.compania.plazasIniciales}`);
    expect(ex.provisiones.cambia).toContain(String(r.diaPerfecto.provisiones));
    expect(ex.modo.sirve).toContain(
      String(config.modos.muertePermanente.multPuntuacion).replace(".", ","),
    );
    expect(ex.reloj.cambia).toContain(`${r.utPorTramo} UT`);
  });

  it("TC-939 [alternativo] con otra configuración las cifras cambian (no hay números fijos en los textos)", () => {
    const otra = {
      ...config,
      reloj: { ...config.reloj, vigilia: { ...config.reloj.vigilia, tramos: 33 } },
      compania: { ...config.compania, plazasMax: 9 },
    };
    const e = explicacionesCabecera(otra);
    expect(e.vigilia.que).toContain("33 tramos");
    expect(e.plazas.que).toContain("9");
  });
});

describe("P-07 y P-10 colocación de los popups dentro de la ventana", () => {
  const dentro = (
    p: { left: number; top: number },
    tam: { width: number; height: number },
    v: { width: number; height: number },
  ) =>
    p.left >= 8 &&
    p.top >= 8 &&
    p.left + tam.width <= v.width - 8 &&
    p.top + tam.height <= v.height - 8;

  it("TC-939 cabe en el lado preferido: se queda ahí, centrado sobre el ancla", () => {
    const ancla: CajaFlotante = { left: 600, top: 10, width: 40, height: 20 };
    const p = colocarJunto(ancla, { width: 200, height: 100 }, { width: 1280, height: 720 });
    expect(p).toEqual({ left: 520, top: 36, lado: "abajo" });
  });

  it("TC-939 [alternativo] el botón «Marchar» pegado al borde derecho: la confirmación pasa a la izquierda", () => {
    const marchar: CajaFlotante = { left: 1150, top: 600, width: 120, height: 36 };
    const tam = { width: 320, height: 170 };
    for (const v of [
      { width: 1280, height: 720 },
      { width: 1366, height: 768 },
    ]) {
      const p = colocarJunto(marchar, tam, v, "derecha");
      expect(p.lado).toBe(v.width - 1270 >= 334 ? "derecha" : "izquierda");
      expect(dentro(p, tam, v)).toBe(true);
    }
  });

  it("TC-939 [alternativo] el ancla cerca del borde inferior (o fuera de la vista): el popup se encaja dentro", () => {
    const v = { width: 1280, height: 720 };
    const tam = { width: 320, height: 170 };
    for (const ancla of [
      { left: 500, top: 700, width: 120, height: 36 },
      { left: 500, top: 900, width: 120, height: 36 },
      { left: -50, top: -40, width: 30, height: 20 },
    ]) {
      const p = colocarJunto(ancla, tam, v, "derecha");
      expect(dentro(p, tam, v), JSON.stringify(ancla)).toBe(true);
    }
  });

  it("TC-939 [alternativo] un popup más ancho que la ventana se pega al margen izquierdo", () => {
    const p = colocarJunto(
      { left: 10, top: 10, width: 20, height: 20 },
      { width: 2000, height: 50 },
      { width: 1280, height: 720 },
    );
    expect(p.left).toBe(8);
  });
});
