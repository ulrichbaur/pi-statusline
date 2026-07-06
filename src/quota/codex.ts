import type { QuotaAdapter } from "./types.js";

export function createCodexQuotaAdapter(): QuotaAdapter {
  return {
    provider: "codex",
    async getQuota() {
      // Placeholder: wire this to Codex subscription usage once the generic statusline is stable.
      return undefined;
    },
  };
}
