// Cliente HTTP mínimo de la API de cuentas (T3.1) para los tests: cookie de sesión manual y traza para evidencias.

export interface ApiResponse {
  readonly status: number;
  readonly body: unknown;
  readonly setCookie: string[];
  readonly location: string | null;
}

export async function api(
  url: string,
  path: string,
  o: { method?: string; cookie?: string; body?: unknown; trace?: string[] } = {},
): Promise<ApiResponse> {
  const method = o.method ?? "GET";
  const headers: Record<string, string> = {};
  if (o.cookie) headers.cookie = o.cookie;
  if (o.body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(`${url}${path}`, {
    method,
    headers,
    redirect: "manual",
    ...(o.body !== undefined ? { body: JSON.stringify(o.body) } : {}),
  });
  const text = await res.text();
  let body: unknown = text;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    /* texto */
  }
  const r = {
    status: res.status,
    body,
    setCookie: res.headers.getSetCookie(),
    location: res.headers.get("location"),
  };
  o.trace?.push(
    `[${new Date().toISOString()}] HTTP ${method} ${path}${o.body !== undefined ? ` ${JSON.stringify(o.body)}` : ""} → ${r.status} ${typeof body === "string" ? body.slice(0, 200) : JSON.stringify(body)}`,
  );
  return r;
}

/** Valor `nombre=valor` de una cookie en las cabeceras Set-Cookie (para reenviarla). */
export function cookieFrom(setCookie: readonly string[], name: string): string | null {
  const c = setCookie.find((h) => h.startsWith(`${name}=`));
  return c ? (c.split(";")[0] ?? null) : null;
}

/** Inicio de sesión con el proveedor falso: cookie de sesión + token de juego. */
export async function fakeLogin(
  url: string,
  name: string,
  trace?: string[],
): Promise<{ cookie: string; token: string; userId: string; alias: string }> {
  const login = await api(url, "/auth/fake/login", {
    method: "POST",
    body: { name },
    ...(trace ? { trace } : {}),
  });
  const cookie = cookieFrom(login.setCookie, "pd_session");
  if (login.status !== 200 || !cookie) throw new Error(`login falso fallido: ${login.status}`);
  const t = await api(url, "/me/game-token", { cookie, ...(trace ? { trace } : {}) });
  const me = login.body as { id: string; alias: string };
  return { cookie, token: (t.body as { token: string }).token, userId: me.id, alias: me.alias };
}
