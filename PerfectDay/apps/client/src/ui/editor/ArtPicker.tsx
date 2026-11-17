/** Selector de sprite o icono de la biblioteca procedural para la clase de la unidad (DEC-039). */
import { ArtSvg } from "../../art/ArtSvg";
import { iconsForClass, spritesForClass, type ArtKind } from "../../art/library";

interface Props {
  readonly kind: ArtKind;
  readonly classId: string;
  readonly value: string | undefined;
  readonly onChange: (id: string) => void;
}

export function ArtPicker({ kind, classId, value, onChange }: Props) {
  const entries = kind === "sprite" ? spritesForClass(classId) : iconsForClass(classId);
  if (entries.length === 0)
    return <p className="aviso">Esta clase no tiene {kind}s en la biblioteca.</p>;
  return (
    <div className="arte-selector" role="radiogroup" data-testid={`selector-${kind}`}>
      {entries.map((e) => (
        <button
          type="button"
          key={e.id}
          role="radio"
          aria-checked={value === e.id}
          className={value === e.id ? "elegido" : undefined}
          data-testid={`arte-${e.id}`}
          title={e.name}
          onClick={() => onChange(e.id)}
        >
          <ArtSvg
            entry={e}
            size={kind === "sprite" ? 56 : 36}
            background={kind === "sprite" ? "#2f6fdb" : undefined}
          />
          <small>{e.variant}</small>
        </button>
      ))}
    </div>
  );
}
