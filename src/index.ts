export { syncEnvExample, formatHumanReport, exitCodeForResult } from "./compare.js";
export { parseEnvExampleContent, readEnvExampleKeys, resolveExamplePath } from "./env-example.js";
export {
  collectSourceFiles,
  extractEnvUsagesFromSource,
  scanSourceTree,
} from "./scan.js";
export { parseArgs, printHelp, runCli, VERSION } from "./cli.js";
export type {
  CliOptions,
  EnvKeyUsage,
  SyncOptions,
  SyncResult,
} from "./types.js";
