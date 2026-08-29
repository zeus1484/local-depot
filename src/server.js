import path from "node:path";
import { createApp } from "./app.js";
import { Depot } from "./depot.js";

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST ?? "0.0.0.0";
const STORAGE_FILE =
  process.env.DEPOT_STORAGE ?? path.join(process.cwd(), "data", "depot.json");

async function main() {
  const depot = new Depot({ storageFile: STORAGE_FILE });
  await depot.load();

  const app = createApp(depot);
  app.listen(PORT, HOST, () => {
    console.log(`local-depot listening on http://${HOST}:${PORT}`);
    console.log(`persisting artifacts to ${STORAGE_FILE}`);
  });
}

main().catch((err) => {
  console.error("failed to start local-depot", err);
  process.exit(1);
});
