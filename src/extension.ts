import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { CONFIG_PATH, loadConfig } from "./config.js";
import { withQuotaCache } from "./quota/cache.js";
import { createCodexQuotaAdapter } from "./quota/codex.js";
import { createOpenCodeGoQuotaAdapter } from "./quota/opencode-go.js";
import type { QuotaAdapter } from "./quota/types.js";
import { createStatuslineRuntime } from "./statusline.js";

export default async function (pi: ExtensionAPI) {
  const config = await loadConfig();
  const adapters: QuotaAdapter[] = [];

  if (config.quotas.codex) adapters.push(withQuotaCache(createCodexQuotaAdapter()));
  if (config.quotas.opencodeGo) {
    adapters.push(
      withQuotaCache(
        createOpenCodeGoQuotaAdapter({
          workspaceId: config.opencodeGo?.workspaceId,
          authCookie: process.env.OPENCODE_GO_AUTH_COOKIE,
        }),
      ),
    );
  }

  const statusline = createStatuslineRuntime(pi, adapters);
  const update = (ctx: ExtensionContext) => void statusline.update(ctx);

  pi.on("session_start", async (_event, ctx) => update(ctx));
  pi.on("model_select", async (_event, ctx) => update(ctx));
  pi.on("thinking_level_select", async (_event, ctx) => update(ctx));
  pi.on("message_end", async (_event, ctx) => update(ctx));
  pi.on("turn_end", async (_event, ctx) => update(ctx));
  pi.on("session_shutdown", async (_event, ctx) => statusline.dispose(ctx));

  pi.registerCommand("statusline-config", {
    description: "Show pi-statusline config path and effective non-secret config.",
    handler: async (_args, ctx) => {
      ctx.ui.notify(`${CONFIG_PATH}\n${JSON.stringify(config, null, 2)}`, "info");
    },
  });
}
