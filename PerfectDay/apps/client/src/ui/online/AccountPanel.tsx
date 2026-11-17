/**
 * Cuenta en la portada (HU-024): inicio de sesión con los proveedores que anuncia el servidor (con
 * `fake`, un campo de nombre), elección de alias la primera vez y acceso al lobby. Sin modo invitado.
 */
import { useState } from "react";
import { AliasSchema, type Me } from "@perfectday/protocol";
import {
  ApiError,
  aliasChosen,
  markAliasChosen,
  type AccountApi,
  type Provider,
} from "../../net/api";

const PROVIDER_NAME: Record<Provider, string> = {
  google: "Google",
  discord: "Discord",
  fake: "Proveedor de pruebas",
};

interface Props {
  readonly api: AccountApi;
  readonly providers: readonly Provider[];
  readonly me: Me | null;
  readonly onMe: (me: Me | null) => void;
  readonly onEnterLobby: () => void;
  /** F4: abre el editor de unidades (requiere sesión). */
  readonly onOpenEditor?: () => void;
}

const errText = (e: unknown) =>
  e instanceof ApiError ? `${e.message} (${e.code})` : e instanceof Error ? e.message : String(e);

export function AccountPanel({ api, providers, me, onMe, onEnterLobby, onOpenEditor }: Props) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Fuerza volver a mostrar el formulario de alias tras elegirlo (aliasChosen lee localStorage).
  const [, setTick] = useState(0);

  const run = async (fn: () => Promise<void>) => {
    setBusy(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!me) {
    return (
      <section className="online cuenta" data-testid="login">
        <h2>En línea (1 contra 1)</h2>
        <p>
          Inicia sesión para jugar en línea. No hay contraseñas: usamos tu cuenta de un proveedor.
        </p>
        <div className="botones">
          {providers
            .filter((p): p is Exclude<Provider, "fake"> => p !== "fake")
            .map((p) => (
              <button
                key={p}
                type="button"
                data-testid={`login-${p}`}
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    const m = await api.beginOAuth(p);
                    if (m) onMe(m);
                  })
                }
              >
                Entrar con {PROVIDER_NAME[p]}
              </button>
            ))}
        </div>
        {providers.length === 0 && (
          <p className="aviso-error" role="alert" data-testid="login-sin-proveedores">
            El servidor no tiene ningún proveedor de inicio de sesión configurado. Define las
            credenciales de Google o Discord en <code>.env</code> (plantilla{" "}
            <code>.env.example</code>) o arranca en desarrollo con <code>PD_AUTH_FAKE=1</code>, y
            reinicia el servidor.
          </p>
        )}
        {providers.includes("fake") && (
          <form
            className="botones login-falso"
            onSubmit={(e) => {
              e.preventDefault();
              void run(async () => onMe(await api.fakeLogin(name)));
            }}
          >
            <label>
              {PROVIDER_NAME.fake}: nombre{" "}
              <input
                data-testid="login-fake-nombre"
                value={name}
                maxLength={20}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <button
              type="submit"
              data-testid="login-fake"
              disabled={busy || name.trim().length === 0}
            >
              Entrar
            </button>
          </form>
        )}
        {error && (
          <p className="aviso-error" role="alert" data-testid="login-error">
            {error}
          </p>
        )}
      </section>
    );
  }

  if (!aliasChosen(me)) {
    return (
      <AliasForm
        me={me}
        busy={busy}
        error={error}
        onSubmit={(alias) =>
          void run(async () => {
            const updated = alias === me.alias ? me : await api.setAlias(alias);
            markAliasChosen(updated);
            onMe(updated);
            setTick((t) => t + 1);
          })
        }
      />
    );
  }

  return (
    <section className="online cuenta" data-testid="sesion">
      <h2>En línea (1 contra 1)</h2>
      <p>
        Conectado como <strong data-testid="alias">{me.alias}</strong> ({PROVIDER_NAME[me.provider]}
        )
      </p>
      <div className="botones">
        <button type="button" data-testid="entrar-lobby" onClick={onEnterLobby}>
          Entrar al lobby
        </button>
        {onOpenEditor && (
          <button type="button" data-testid="abrir-editor" onClick={onOpenEditor}>
            Editor de unidades
          </button>
        )}
        <button
          type="button"
          data-testid="cerrar-sesion"
          disabled={busy}
          onClick={() =>
            void run(async () => {
              await api.logout();
              onMe(null);
            })
          }
        >
          Cerrar sesión
        </button>
      </div>
      {error && (
        <p className="aviso-error" role="alert">
          {error}
        </p>
      )}
    </section>
  );
}

function AliasForm(props: {
  me: Me;
  busy: boolean;
  error: string | null;
  onSubmit: (alias: string) => void;
}) {
  const [alias, setAlias] = useState(props.me.alias);
  const check = AliasSchema.safeParse(alias);
  return (
    <section className="online cuenta" data-testid="elegir-alias">
      <h2>Elige tu alias</h2>
      <p>Es el nombre que verán los demás jugadores. Podrás jugar en cuanto lo confirmes.</p>
      <form
        className="botones"
        onSubmit={(e) => {
          e.preventDefault();
          if (check.success) props.onSubmit(check.data);
        }}
      >
        <input
          data-testid="alias-texto"
          aria-label="Alias"
          value={alias}
          maxLength={20}
          onChange={(e) => setAlias(e.target.value)}
        />
        <button type="submit" data-testid="alias-confirmar" disabled={props.busy || !check.success}>
          Confirmar alias
        </button>
      </form>
      {!check.success && (
        <p className="aviso-error" data-testid="alias-invalido">
          De 3 a 20 caracteres: letras, números, espacio, _ o -.
        </p>
      )}
      {props.error && (
        <p className="aviso-error" role="alert" data-testid="alias-error">
          {props.error}
        </p>
      )}
    </section>
  );
}
