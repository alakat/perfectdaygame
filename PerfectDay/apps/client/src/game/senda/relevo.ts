/**
 * Ola 4, A-19 (DEC-113 propuesta): textos del relevo entre asaltos. Explica que la parada SIGUE (asalto N de M contra
 * el mismo rival) y qué se arrastra al siguiente asalto: PV de la compañía, las caídas de esta parada (no vuelven),
 * la vida de los rivales que quedan y quién ya cuenta como participante. Puro: lee el estado pendiente del núcleo
 * (`EstadoAsalto`), no recalcula reglas (DEC-079).
 */
import { unitMaxPv, type Pendiente, type RunState, type SendaCtx } from "@perfectday/senda";

export interface TextosRelevo {
  readonly titulo: string;
  readonly sigue: string;
  readonly arrastra: readonly { readonly id: string; readonly texto: string }[];
  readonly premio: string;
}

type Despliegue = Extract<Pendiente, { fase: "despliegue" }>;

const lista = (xs: readonly string[]): string =>
  xs.length <= 1 ? (xs[0] ?? "") : `${xs.slice(0, -1).join(", ")} y ${xs.at(-1) ?? ""}`;

/** Textos del relevo, o null si no es un relevo (primer asalto). */
export function textosRelevo(ctx: SendaCtx, run: RunState, p: Despliegue): TextosRelevo | null {
  if (p.asalto <= 1) return null;
  const nombre = (k: string) =>
    run.compania.find((u) => u.key === k)?.nombre ??
    run.muertas.find((u) => u.key === k)?.nombre ??
    k;
  const heridas = run.compania
    .filter((u) => !p.bloqueadas.includes(u.key))
    .flatMap((u) => {
      const max = unitMaxPv(ctx, run, u.key);
      return u.pv < max ? [`${u.nombre} ${u.pv}/${max}`] : [];
    });
  const arrastra: { id: string; texto: string }[] = [
    {
      id: "pv",
      texto:
        heridas.length > 0
          ? `Los PV de tu compañía: no se curan entre asaltos (${lista(heridas)}).`
          : "Los PV de tu compañía: no se curan entre asaltos (ahora nadie está herido).",
    },
  ];
  if (p.bloqueadas.length > 0)
    arrastra.push({
      id: "caidas",
      texto: `Las caídas de esta parada no pueden volver a entrar: ${lista(p.bloqueadas.map(nombre))}.`,
    });
  if (p.pvRival && Object.keys(p.pvRival).length > 0)
    arrastra.push({
      id: "rival",
      texto: "Los rivales que siguen en pie conservan las heridas del asalto anterior.",
    });
  if (p.participantes.length > 0)
    arrastra.push({
      id: "participantes",
      texto: `Ya cuentan como participantes (ganan Experiencia al final aunque no entren ahora): ${lista(
        p.participantes.map(nombre),
      )}.`,
    });
  return {
    titulo: `Asalto ${p.asalto} de ${p.asaltos}: la parada sigue`,
    sigue: `Has ganado el asalto ${p.asalto - 1}, pero ${p.rival.name} aún no ha caído: queda${
      p.asaltos - p.asalto + 1 === 1 ? "" : "n"
    } ${p.asaltos - p.asalto + 1 === 1 ? "este asalto" : `${p.asaltos - p.asalto + 1} asaltos`}. Elige quién entra.`,
    arrastra,
    premio:
      p.asalto === p.asaltos
        ? "Es el último asalto: al ganarlo se cobran las provisiones, el botín y la Experiencia de toda la parada."
        : "Las provisiones, el botín y la Experiencia se cobran al ganar el último asalto.",
  };
}
