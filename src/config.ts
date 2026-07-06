import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";

export type StatuslineConfig = {
  opencodeGo?: {
    workspaceId?: string;
  };
  quotas: {
    codex: boolean;
    opencodeGo: boolean;
  };
};

export const DEFAULT_CONFIG: StatuslineConfig = {
  quotas: {
    codex: true,
    opencodeGo: true,
  },
};

export const CONFIG_PATH = join(homedir(), ".pi", "agent", "pi-statusline.json");

export async function loadConfig(): Promise<StatuslineConfig> {
  try {
    const raw = JSON.parse(await readFile(CONFIG_PATH, "utf8"));
    return {
      ...DEFAULT_CONFIG,
      ...raw,
      quotas: { ...DEFAULT_CONFIG.quotas, ...raw.quotas },
    };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return DEFAULT_CONFIG;
    throw error;
  }
}
