import path from "node:path";
import { exitCodeForResult, formatHumanReport, syncEnvExample } from "./compare.js";
import type { CliOptions } from "./types.js";

export const VERSION = "0.1.0";

export function printHelp(): string {
  return `env-example-sync v${VERSION}

Scan source for process.env / import.meta.env keys and compare them to .env.example.
Missing keys = error (exit 1). Unused example keys = warn (exit 0 unless missing).

Usage:
  env-example-sync [options] [rootDir]

Options:
  -h, --help              Show this help
  -v, --version           Show version
  -e, --example <path>    Path to env example file (default: <root>/.env.example)
  -j, --json              Print machine-readable JSON report
  --root <dir>            Project root to scan (default: cwd or positional rootDir)

Examples:
  env-example-sync
  env-example-sync ./my-app
  env-example-sync --example .env.sample --json
`;
}

export function parseArgs(argv: string[]): CliOptions {
  const opts: CliOptions = {
    rootDir: process.cwd(),
    examplePath: ".env.example",
    json: false,
    help: false,
    version: false,
  };

  const positionals: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "-h" || arg === "--help") {
      opts.help = true;
      continue;
    }
    if (arg === "-v" || arg === "--version") {
      opts.version = true;
      continue;
    }
    if (arg === "-j" || arg === "--json") {
      opts.json = true;
      continue;
    }
    if (arg === "-e" || arg === "--example") {
      const next = argv[++i];
      if (!next) throw new Error(`${arg} requires a path`);
      opts.examplePath = next;
      continue;
    }
    if (arg === "--root") {
      const next = argv[++i];
      if (!next) throw new Error("--root requires a directory");
      opts.rootDir = next;
      continue;
    }
    if (arg.startsWith("-")) {
      throw new Error(`unknown option: ${arg}`);
    }
    positionals.push(arg);
  }

  if (positionals.length > 1) {
    throw new Error("expected at most one rootDir positional argument");
  }
  if (positionals[0]) {
    opts.rootDir = positionals[0];
  }

  return opts;
}

export async function runCli(
  argv: string[],
  io: { stdout: (s: string) => void; stderr: (s: string) => void } = {
    stdout: (s) => process.stdout.write(s + (s.endsWith("\n") ? "" : "\n")),
    stderr: (s) => process.stderr.write(s + (s.endsWith("\n") ? "" : "\n")),
  },
): Promise<number> {
  let opts: CliOptions;
  try {
    opts = parseArgs(argv);
  } catch (err) {
    io.stderr(err instanceof Error ? err.message : String(err));
    io.stderr(printHelp());
    return 2;
  }

  if (opts.help) {
    io.stdout(printHelp());
    return 0;
  }
  if (opts.version) {
    io.stdout(VERSION);
    return 0;
  }

  const rootDir = path.resolve(opts.rootDir);
  try {
    const result = syncEnvExample({
      rootDir,
      examplePath: opts.examplePath,
    });

    if (opts.json) {
      io.stdout(
        JSON.stringify(
          {
            rootDir,
            examplePath: opts.examplePath,
            ...result,
            exitCode: exitCodeForResult(result),
          },
          null,
          2,
        ),
      );
    } else {
      const report = formatHumanReport(result, rootDir);
      if (result.missing.length > 0) {
        io.stderr(report);
      } else if (result.unused.length > 0) {
        io.stdout(report);
      } else {
        io.stdout(report);
      }
    }

    return exitCodeForResult(result);
  } catch (err) {
    io.stderr(err instanceof Error ? err.message : String(err));
    return 2;
  }
}
