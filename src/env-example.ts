import fs from "node:fs";
import path from "node:path";

/**
 * Parse a .env.example (or dotenv-style) file into declared key names.
 * - Ignores blank lines and comments (# ...)
 * - Supports KEY=value, export KEY=value, KEY: value (common variants)
 * - Does not expand interpolations; only collects key names
 */
export function parseEnvExampleContent(content: string): string[] {
  const keys: string[] = [];
  const seen = new Set<string>();
  const lines = content.split(/\r?\n/);

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith("#")) continue;

    let body = line;
    if (body.startsWith("export ")) {
      body = body.slice("export ".length).trim();
    }

    const eq = body.indexOf("=");
    const colon = body.indexOf(":");
    let keyPart: string | null = null;
    if (eq >= 0 && (colon < 0 || eq < colon)) {
      keyPart = body.slice(0, eq).trim();
    } else if (colon >= 0) {
      keyPart = body.slice(0, colon).trim();
    } else {
      continue;
    }

    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(keyPart)) continue;
    if (seen.has(keyPart)) continue;
    seen.add(keyPart);
    keys.push(keyPart);
  }

  return keys;
}

export function readEnvExampleKeys(exampleFilePath: string): string[] {
  const abs = path.resolve(exampleFilePath);
  if (!fs.existsSync(abs)) {
    throw new Error(`env example file not found: ${abs}`);
  }
  const content = fs.readFileSync(abs, "utf8");
  return parseEnvExampleContent(content);
}

export function resolveExamplePath(rootDir: string, examplePath?: string): string {
  if (examplePath) {
    return path.isAbsolute(examplePath)
      ? examplePath
      : path.resolve(rootDir, examplePath);
  }
  return path.resolve(rootDir, ".env.example");
}
