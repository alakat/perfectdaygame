// T3.1 (DEC-017): proveedores OAuth reales con arctic (Authorization Code + PKCE). Credenciales por entorno:
// si faltan, el proveedor no se ofrece. El intercambio y el perfil quedan tras una interfaz para probar el flujo
// HTTP completo sin red (los tests inyectan un proveedor de prueba).
import { Discord, Google, decodeIdToken } from "arctic";
import type { AuthConfig } from "../config";

export interface OAuthProfile {
  readonly subject: string;
  readonly displayName: string;
}

export interface OAuthProvider {
  readonly name: "google" | "discord";
  authorizationUrl(state: string, codeVerifier: string): URL;
  profile(code: string, codeVerifier: string): Promise<OAuthProfile>;
}

export const callbackUrl = (cfg: AuthConfig, provider: string) =>
  `${cfg.publicUrl}${cfg.apiPrefix}/auth/${provider}/callback`;

export function googleProvider(cfg: AuthConfig): OAuthProvider | null {
  if (!cfg.google) return null;
  const client = new Google(
    cfg.google.clientId,
    cfg.google.clientSecret,
    callbackUrl(cfg, "google"),
  );
  return {
    name: "google",
    authorizationUrl: (state, verifier) =>
      client.createAuthorizationURL(state, verifier, ["openid", "profile"]),
    async profile(code, verifier) {
      const tokens = await client.validateAuthorizationCode(code, verifier);
      // El id_token llega directamente de Google por TLS en el intercambio del código: no hace falta revalidar la firma.
      const claims = decodeIdToken(tokens.idToken()) as {
        sub?: unknown;
        name?: unknown;
        given_name?: unknown;
      };
      if (typeof claims.sub !== "string") throw new Error("id_token sin sub");
      const name = typeof claims.given_name === "string" ? claims.given_name : claims.name;
      return { subject: claims.sub, displayName: typeof name === "string" ? name : "Jugador" };
    },
  };
}

export function discordProvider(cfg: AuthConfig): OAuthProvider | null {
  if (!cfg.discord) return null;
  const client = new Discord(
    cfg.discord.clientId,
    cfg.discord.clientSecret,
    callbackUrl(cfg, "discord"),
  );
  return {
    name: "discord",
    authorizationUrl: (state, verifier) =>
      client.createAuthorizationURL(state, verifier, ["identify"]),
    async profile(code, verifier) {
      const tokens = await client.validateAuthorizationCode(code, verifier);
      const res = await fetch("https://discord.com/api/users/@me", {
        headers: { Authorization: `Bearer ${tokens.accessToken()}` },
      });
      if (!res.ok) throw new Error(`Discord /users/@me respondió ${res.status}`);
      const u = (await res.json()) as { id?: unknown; username?: unknown; global_name?: unknown };
      if (typeof u.id !== "string") throw new Error("perfil de Discord sin id");
      const name = typeof u.global_name === "string" ? u.global_name : u.username;
      return { subject: u.id, displayName: typeof name === "string" ? name : "Jugador" };
    },
  };
}

export function realProviders(cfg: AuthConfig): OAuthProvider[] {
  return [googleProvider(cfg), discordProvider(cfg)].filter((p): p is OAuthProvider => p !== null);
}
