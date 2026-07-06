import type { QuotaAdapter } from "./types.js";

export type OpenCodeGoOptions = {
  workspaceId?: string;
  authCookie?: string;
};

export function createOpenCodeGoQuotaAdapter(_options: OpenCodeGoOptions): QuotaAdapter {
  return {
    provider: "opencode-go",
    async getQuota() {
      // Placeholder: scrape https://opencode.ai/workspace/<workspaceId>/go in the next phase.
      return undefined;
    },
  };
}
