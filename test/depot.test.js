import assert from "node:assert/strict";
import { test } from "node:test";
import { Depot, DepotError, isValidName, isValidVersion } from "../src/depot.js";

test("publish stores and lists an artifact", async () => {
  const depot = new Depot();
  const artifact = await depot.publish({
    name: "my-lib",
    version: "1.0.0",
    description: "demo",
  });
  assert.equal(artifact.name, "my-lib");
  assert.equal(artifact.version, "1.0.0");
  assert.ok(artifact.publishedAt);
  assert.equal(depot.list().length, 1);
});

test("list is sorted by name then version", async () => {
  const depot = new Depot();
  await depot.publish({ name: "beta", version: "1.0.0" });
  await depot.publish({ name: "alpha", version: "2.0.0" });
  await depot.publish({ name: "alpha", version: "1.0.0" });
  assert.deepEqual(
    depot.list().map((a) => `${a.name}@${a.version}`),
    ["alpha@1.0.0", "alpha@2.0.0", "beta@1.0.0"],
  );
});

test("republishing the same name+version is rejected", async () => {
  const depot = new Depot();
  await depot.publish({ name: "dup", version: "1.0.0" });
  await assert.rejects(
    () => depot.publish({ name: "dup", version: "1.0.0" }),
    (err) => err instanceof DepotError && err.code === "ALREADY_EXISTS",
  );
});

test("invalid name and version are rejected", async () => {
  const depot = new Depot();
  await assert.rejects(() => depot.publish({ name: "Bad Name", version: "1.0.0" }));
  await assert.rejects(() => depot.publish({ name: "ok", version: "not-a-version" }));
});

test("versionsOf returns only matching name", async () => {
  const depot = new Depot();
  await depot.publish({ name: "lib", version: "1.0.0" });
  await depot.publish({ name: "lib", version: "1.1.0" });
  await depot.publish({ name: "other", version: "1.0.0" });
  assert.equal(depot.versionsOf("lib").length, 2);
});

test("validators behave as expected", () => {
  assert.ok(isValidName("my-lib_2.0"));
  assert.ok(!isValidName("Bad Name"));
  assert.ok(isValidVersion("1.2.3"));
  assert.ok(!isValidVersion("v1"));
});
