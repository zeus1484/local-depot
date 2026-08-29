import { promises as fs } from "node:fs";
import path from "node:path";

/**
 * In-memory artifact depot with optional JSON file persistence.
 *
 * An artifact is identified by its name and version. Re-publishing the same
 * name+version is rejected so the depot behaves like an immutable registry.
 */
export class Depot {
  constructor({ storageFile = null } = {}) {
    this.storageFile = storageFile;
    /** @type {Map<string, object>} keyed by `${name}@${version}` */
    this.artifacts = new Map();
  }

  static key(name, version) {
    return `${name}@${version}`;
  }

  async load() {
    if (!this.storageFile) return;
    try {
      const raw = await fs.readFile(this.storageFile, "utf8");
      const parsed = JSON.parse(raw);
      for (const artifact of parsed) {
        this.artifacts.set(Depot.key(artifact.name, artifact.version), artifact);
      }
    } catch (err) {
      if (err.code !== "ENOENT") throw err;
    }
  }

  async persist() {
    if (!this.storageFile) return;
    await fs.mkdir(path.dirname(this.storageFile), { recursive: true });
    const data = JSON.stringify([...this.artifacts.values()], null, 2);
    await fs.writeFile(this.storageFile, data, "utf8");
  }

  list() {
    return [...this.artifacts.values()].sort((a, b) => {
      if (a.name === b.name) return a.version.localeCompare(b.version);
      return a.name.localeCompare(b.name);
    });
  }

  versionsOf(name) {
    return this.list().filter((artifact) => artifact.name === name);
  }

  get(name, version) {
    return this.artifacts.get(Depot.key(name, version)) ?? null;
  }

  async publish({ name, version, description = "" }) {
    if (!isValidName(name)) {
      throw new DepotError("INVALID_NAME", "name must match [a-z0-9][a-z0-9-_.]*");
    }
    if (!isValidVersion(version)) {
      throw new DepotError("INVALID_VERSION", "version must look like 1.2.3");
    }
    const key = Depot.key(name, version);
    if (this.artifacts.has(key)) {
      throw new DepotError("ALREADY_EXISTS", `${key} is already published`);
    }
    const artifact = {
      name,
      version,
      description: String(description),
      publishedAt: new Date().toISOString(),
    };
    this.artifacts.set(key, artifact);
    await this.persist();
    return artifact;
  }
}

export class DepotError extends Error {
  constructor(code, message) {
    super(message);
    this.name = "DepotError";
    this.code = code;
  }
}

export function isValidName(name) {
  return typeof name === "string" && /^[a-z0-9][a-z0-9\-_.]*$/.test(name);
}

export function isValidVersion(version) {
  return typeof version === "string" && /^\d+\.\d+\.\d+([-.][0-9a-z]+)*$/i.test(version);
}
