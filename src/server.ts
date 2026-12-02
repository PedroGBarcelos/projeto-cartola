/** Servidor local para desenvolvimento e produção fora da Vercel. */
import express from "express";
import { existsSync } from "node:fs";
import path from "node:path";
import { app } from "./app";

const PORT = Number(process.env.PORT ?? 3001);

const dist = path.resolve("web/dist");
if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get("*", (_req, res) => res.sendFile(path.join(dist, "index.html")));
}

app.listen(PORT, () => console.log(`API em http://localhost:${PORT}/api/top5`));
