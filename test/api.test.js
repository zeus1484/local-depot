import assert from "node:assert/strict";
import { test } from "node:test";
import { createApp } from "../src/app.js";
import { Depot } from "../src/depot.js";

/** Start the app on an ephemeral port and return a base URL + closer. */
async function startServer() {
  const depot = new Depot();
  const app = createApp(depot);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address();
  return {
    base: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test("health endpoint reports ok", async () => {
  const { base, close } = await startServer();
  try {
    const res = await fetch(`${base}/api/health`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.status, "ok");
    assert.equal(body.artifacts, 0);
  } finally {
    await close();
  }
});

test("publish then list round-trips over HTTP", async () => {
  const { base, close } = await startServer();
  try {
    const publish = await fetch(`${base}/api/packages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "widget", version: "1.2.3", description: "a widget" }),
    });
    assert.equal(publish.status, 201);

    const list = await fetch(`${base}/api/packages`);
    const { packages } = await list.json();
    assert.equal(packages.length, 1);
    assert.equal(packages[0].name, "widget");
    assert.equal(packages[0].version, "1.2.3");
  } finally {
    await close();
  }
});

test("duplicate publish returns 409", async () => {
  const { base, close } = await startServer();
  try {
    const payload = {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "dup", version: "1.0.0" }),
    };
    await fetch(`${base}/api/packages`, payload);
    const second = await fetch(`${base}/api/packages`, payload);
    assert.equal(second.status, 409);
  } finally {
    await close();
  }
});

test("unknown package returns 404", async () => {
  const { base, close } = await startServer();
  try {
    const res = await fetch(`${base}/api/packages/does-not-exist`);
    assert.equal(res.status, 404);
  } finally {
    await close();
  }
});
