import fs from "node:fs";
import path from "node:path";

const SOURCE_EXT = new Set([
  ".js",
  ".jsx",
  ".mjs",
  ".cjs",
  ".ts",
  ".tsx",
  ".mts",
  ".cts",
  ".vue",
  ".svelte",
]);

const DEFAULT_EXCLUDE_DIR_NAMES = new Set([
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".git",
  ".svn",
  ".hg",
  ".next",
  ".nuxt",
  ".output",
  ".turbo",
  ".cache",
  "vendor",
]);

/**
 * Match process.env.KEY / process.env["KEY"] / process.env['KEY']
 * and import.meta.env.KEY / import.meta.env["KEY"] / import.meta.env['KEY']
 * Also Vite-style import.meta.env.VITE_* and optional chaining process.env?.KEY
 */
const ENV_ACCESS_RE =
  /(?:process\.env|import\.meta\.env)\s*(?:\?\.\s*|\.\s*)([A-Za-z_][A-Za-z0-9_]*)|(?:process\.env|import\.meta\.env)\s*(?:\?\.)?\s*\[\s*['"]([A-Za-z_][A-Za-z0-9_]*)['"]\s*\]/g;

export type FoundUsage = {
  key: string;
  file: string;
  line: number;
  kind: "process.env" | "import.meta.env";
};

function lineNumberAt(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index && i < source.length; i++) {
    if (source.charCodeAt(i) === 10) line++;
  }
  return line;
}

export function extractEnvUsagesFromSource(
  source: string,
  filePath: string,
): FoundUsage[] {
  const usages: FoundUsage[] = [];
  ENV_ACCESS_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ENV_ACCESS_RE.exec(source)) !== null) {
    const key = match[1] ?? match[2];
    if (!key) continue;
    const snippet = match[0];
    const kind: FoundUsage["kind"] = /import\.meta\.env/.test(snippet)
      ? "import.meta.env"
      : "process.env";
    usages.push({
      key,
      file: filePath,
      line: lineNumberAt(source, match.index),
      kind,
    });
  }
  return usages;
}

function shouldSkipDir(name: string): boolean {
  return DEFAULT_EXCLUDE_DIR_NAMES.has(name);
}

function walkFiles(dir: string, out: string[]): void {
  let entries: fs.Dirent[];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (shouldSkipDir(entry.name)) continue;
      walkFiles(full, out);
      continue;
    }
    if (!entry.isFile()) continue;
    const ext = path.extname(entry.name).toLowerCase();
    if (!SOURCE_EXT.has(ext)) continue;
    out.push(full);
  }
}

export function collectSourceFiles(rootDir: string): string[] {
  const abs = path.resolve(rootDir);
  const files: string[] = [];
  walkFiles(abs, files);
  files.sort((a, b) => a.localeCompare(b));
  return files;
}

export function scanSourceTree(rootDir: string): FoundUsage[] {
  const files = collectSourceFiles(rootDir);
  const all: FoundUsage[] = [];
  for (const file of files) {
    let text: string;
    try {
      text = fs.readFileSync(file, "utf8");
    } catch {
      continue;
    }
    const relative = path.relative(path.resolve(rootDir), file);
    all.push(...extractEnvUsagesFromSource(text, relative.split(path.sep).join("/")));
  }
  return all;
}
