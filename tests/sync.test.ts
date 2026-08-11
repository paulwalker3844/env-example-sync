import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, it } from "node:test";
import {
  exitCodeForResult,
  extractEnvUsagesFromSource,
  parseArgs,
  parseEnvExampleContent,
  syncEnvExample,
} from "../src/index.js";

const here = path.dirname(fileURLToPath(import.meta.url));
// Compiled tests live in dist/tests → package root is ../..
const fixturesRoot = path.resolve(here, "..", "..", "fixtures");

describe("extractEnvUsagesFromSource", () => {
  it("finds process.env and import.meta.env dot and bracket access", () => {
    const source = `
      const a = process.env.DATABASE_URL;
      const b = process.env["API_KEY"];
      const c = process.env['SESSION_SECRET'];
      const d = import.meta.env.VITE_APP_TITLE;
      const e = import.meta.env["VITE_API_BASE"];
      const f = process.env?.OPTIONAL_FLAG;
    `;
    const usages = extractEnvUsagesFromSource(source, "app.ts");
    const keys = usages.map((u) => u.key).sort();
    assert.deepEqual(keys, [
      "API_KEY",
      "DATABASE_URL",
      "OPTIONAL_FLAG",
      "SESSION_SECRET",
      "VITE_API_BASE",
      "VITE_APP_TITLE",
    ]);
    assert.equal(
      usages.find((u) => u.key === "VITE_APP_TITLE")?.kind,
      "import.meta.env",
    );
    assert.equal(
      usages.find((u) => u.key === "DATABASE_URL")?.kind,
      "process.env",
    );
  });
});

describe("parseEnvExampleContent", () => {
  it("parses keys, skips comments and blanks, supports export", () => {
    const content = `
# comment
DATABASE_URL=postgres://localhost/app

export API_KEY=replace-me
UNUSED_LEGACY=1
# FOO=bar
`;
    assert.deepEqual(parseEnvExampleContent(content), [
      "DATABASE_URL",
      "API_KEY",
      "UNUSED_LEGACY",
    ]);
  });
});

describe("syncEnvExample fixtures", () => {
  it("errors on missing keys from the missing-key fixture", () => {
    const root = path.join(fixturesRoot, "missing-key");
    const result = syncEnvExample({ rootDir: root });
    assert.ok(result.missing.includes("DATABASE_URL"));
    assert.ok(result.missing.includes("API_KEY"));
    assert.equal(exitCodeForResult(result), 1);
  });

  it("warns on unused keys without failing the unused-key fixture", () => {
    const root = path.join(fixturesRoot, "unused-key");
    const result = syncEnvExample({ rootDir: root });
    assert.deepEqual(result.missing, []);
    assert.ok(result.unused.includes("LEGACY_TOKEN"));
    assert.equal(exitCodeForResult(result), 0);
  });

  it("passes the synced fixture with no missing or unused keys", () => {
    const root = path.join(fixturesRoot, "synced");
    const result = syncEnvExample({ rootDir: root });
    assert.deepEqual(result.missing, []);
    assert.deepEqual(result.unused, []);
    assert.equal(exitCodeForResult(result), 0);
    assert.ok(result.usedKeys.includes("DATABASE_URL"));
    assert.ok(result.usedKeys.includes("VITE_APP_TITLE"));
  });
});

describe("parseArgs", () => {
  it("parses help, json, example, and root", () => {
    const opts = parseArgs([
      "--json",
      "--example",
      ".env.sample",
      "--root",
      "./app",
    ]);
    assert.equal(opts.json, true);
    assert.equal(opts.examplePath, ".env.sample");
    assert.equal(opts.rootDir, "./app");
    assert.equal(parseArgs(["-h"]).help, true);
  });
});
