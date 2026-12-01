/**
 * Local / self-hosted entry point. On Vercel the same app runs from api/index.ts.
 * In production (`npm start`) it also serves the built frontend from one origin.
 */
import express from "express";
import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { app } from "./app.js";

const PORT = Number(process.env.PORT ?? 8787);
const here = dirname(fileURLToPath(import.meta.url));
const dist = join(here, "../../frontend/dist");

if (existsSync(dist)) {
  app.use(express.static(dist, { index: false, maxAge: "1h" }));
  app.get("*", (_req, res) => res.sendFile(join(dist, "index.html")));
}

app.listen(PORT, () => {
  console.log(`GovPath API listening on http://localhost:${PORT}`);
});
