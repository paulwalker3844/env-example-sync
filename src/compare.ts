import path from "node:path";
import { readEnvExampleKeys, resolveExamplePath } from "./env-example.js";
import { scanSourceTree } from "./scan.js";
import type { SyncOptions, SyncResult } from "./types.js";

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((a, b) => a.localeCompare(b));
}

/**
 * Compare env keys referenced in source against keys declared in .env.example.
 * - missing: used in source, absent from .env.example (treat as error)
 * - unused: present in .env.example, never referenced in scanned source (treat as warn)
 */
export function syncEnvExample(options: SyncOptions): SyncResult {
  const rootDir = path.resolve(options.rootDir);
  const exampleFile = resolveExamplePath(rootDir, options.examplePath);
  const usages = scanSourceTree(rootDir);
  const usedKeys = uniqueSorted(usages.map((u) => u.key));
  const exampleKeys = uniqueSorted(readEnvExampleKeys(exampleFile));

  const exampleSet = new Set(exampleKeys);
  const usedSet = new Set(usedKeys);

  const missing = usedKeys.filter((k) => !exampleSet.has(k));
  const unused = exampleKeys.filter((k) => !usedSet.has(k));

  return {
    usedKeys,
    exampleKeys,
    missing,
    unused,
    usages,
  };
}

export function formatHumanReport(result: SyncResult, rootLabel: string): string {
  const lines: string[] = [];
  lines.push(`env-example-sync: ${rootLabel}`);
  lines.push(`  used keys:    ${result.usedKeys.length}`);
  lines.push(`  example keys: ${result.exampleKeys.length}`);

  if (result.missing.length === 0 && result.unused.length === 0) {
    lines.push("  status: OK (source and .env.example are in sync)");
    return lines.join("\n");
  }

  if (result.missing.length > 0) {
    lines.push(`  ERROR missing from .env.example (${result.missing.length}):`);
    for (const key of result.missing) {
      const refs = result.usages.filter((u) => u.key === key);
      const sample = refs
        .slice(0, 3)
        .map((u) => `${u.file}:${u.line} (${u.kind})`)
        .join(", ");
      lines.push(`    - ${key}  [${sample}]`);
    }
  }

  if (result.unused.length > 0) {
    lines.push(`  WARN unused in .env.example (${result.unused.length}):`);
    for (const key of result.unused) {
      lines.push(`    - ${key}`);
    }
  }

  return lines.join("\n");
}

/**
 * Exit code contract:
 * - 0 when no missing keys (warnings alone do not fail)
 * - 1 when any missing keys
 */
export function exitCodeForResult(result: SyncResult): number {
  return result.missing.length > 0 ? 1 : 0;
}
