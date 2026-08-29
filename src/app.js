import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { DepotError } from "./depot.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/**
 * Build the Express application around a given Depot instance.
 * Kept separate from server startup so tests can exercise it directly.
 */
export function createApp(depot) {
  const app = express();
  app.use(express.json());
  app.use(express.static(path.join(__dirname, "..", "public")));

  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", artifacts: depot.list().length });
  });

  app.get("/api/packages", (_req, res) => {
    res.json({ packages: depot.list() });
  });

  app.get("/api/packages/:name", (req, res) => {
    const versions = depot.versionsOf(req.params.name);
    if (versions.length === 0) {
      return res.status(404).json({ error: "not_found", name: req.params.name });
    }
    res.json({ name: req.params.name, versions });
  });

  app.post("/api/packages", async (req, res) => {
    const { name, version, description } = req.body ?? {};
    try {
      const artifact = await depot.publish({ name, version, description });
      res.status(201).json(artifact);
    } catch (err) {
      if (err instanceof DepotError) {
        const status = err.code === "ALREADY_EXISTS" ? 409 : 400;
        return res.status(status).json({ error: err.code, message: err.message });
      }
      throw err;
    }
  });

  return app;
}
