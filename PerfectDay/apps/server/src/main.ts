import { buildApp } from "./app";

const port = Number(process.env.PORT ?? 2567);
const host = process.env.HOST ?? "0.0.0.0";
const app = buildApp();
await app.listen({ port, host });
console.log(`perfectday-server escuchando en ${host}:${port}`);
