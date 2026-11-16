import { describe, expect, it } from "vitest";
import { HealthSchema } from "@perfectday/protocol";
import { buildApp } from "./app";

describe("servidor", () => {
  it("GET /health responde ok con el esquema del protocolo", async () => {
    const res = await buildApp().inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(HealthSchema.safeParse(res.json()).success).toBe(true);
  });

  it("una ruta inexistente responde 404", async () => {
    const res = await buildApp().inject({ method: "GET", url: "/no-existe" });
    expect(res.statusCode).toBe(404);
  });
});
