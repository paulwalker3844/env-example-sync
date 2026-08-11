export type EnvKeyUsage = {
  key: string;
  file: string;
  line: number;
  kind: "process.env" | "import.meta.env";
};

export type SyncResult = {
  usedKeys: string[];
  exampleKeys: string[];
  missing: string[];
  unused: string[];
  usages: EnvKeyUsage[];
};

export type SyncOptions = {
  rootDir: string;
  examplePath?: string;
  includeGlobs?: string[];
  excludeGlobs?: string[];
};

export type CliOptions = {
  rootDir: string;
  examplePath: string;
  json: boolean;
  help: boolean;
  version: boolean;
};
