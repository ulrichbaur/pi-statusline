import type { AssistantMessage } from "@earendil-works/pi-ai";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";
import { formatStatusline, type StatusSnapshot } from "./format.js";
import type { QuotaAdapter, QuotaStatus } from "./quota/types.js";

const STATUS_KEY = "pi-statusline";

export type StatuslineRuntime = {
  update(ctx: ExtensionContext): Promise<void>;
};

export function createStatuslineRuntime(pi: ExtensionAPI, adapters: QuotaAdapter[]): StatuslineRuntime {
  const lastQuotaByProvider = new Map<string, QuotaStatus>();

  async function update(ctx: ExtensionContext): Promise<void> {
    if (!ctx.hasUI) return;

    const provider = ctx.model?.provider;
    const quota = await resolveQuota(ctx, adapters).catch(() => undefined);
    if (quota && provider && (quota.windows.length > 0 || quota.error)) {
      lastQuotaByProvider.set(provider, quota);
    }

    const snapshot: StatusSnapshot = {
      provider,
      model: ctx.model?.id,
      thinkingLevel: pi.getThinkingLevel(),
      context: readContextUsage(ctx),
      sessionCost: readSessionCost(ctx),
      cacheHitRate: readCacheHitRate(ctx),
      quota: quota ?? (provider ? lastQuotaByProvider.get(provider) : undefined),
    };

    ctx.ui.setStatus(STATUS_KEY, formatStatusline(snapshot) || undefined);
  }

  return { update };
}

async function resolveQuota(ctx: ExtensionContext, adapters: QuotaAdapter[]): Promise<QuotaStatus | undefined> {
  const provider = ctx.model?.provider;
  const adapter = adapters.find((candidate) => candidate.provider === provider || provider?.includes(candidate.provider));
  if (!adapter) return undefined;
  return adapter.getQuota({ signal: ctx.signal, modelRegistry: ctx.modelRegistry });
}

function readContextUsage(ctx: ExtensionContext): StatusSnapshot["context"] {
  const usage = ctx.getContextUsage() as { tokens: number | null; contextWindow?: number } | undefined;
  if (usage?.tokens == null) return undefined;
  return { tokens: usage.tokens, maxTokens: usage.contextWindow ?? ctx.model?.contextWindow };
}

function readSessionCost(ctx: ExtensionContext): number {
  let total = 0;
  for (const entry of ctx.sessionManager.getBranch()) {
    if (entry.type !== "message" || entry.message.role !== "assistant") continue;
    const message = entry.message as AssistantMessage;
    total += message.usage?.cost?.total ?? 0;
  }
  return total;
}

function readCacheHitRate(ctx: ExtensionContext): number | undefined {
  // CH from the latest assistant message, matching the default footer.
  const entries = ctx.sessionManager.getBranch();
  for (let i = entries.length - 1; i >= 0; i--) {
    const entry = entries[i];
    if (entry.type !== "message" || entry.message.role !== "assistant") continue;
    const usage = (entry.message as AssistantMessage).usage;
    if (!usage) continue;
    const promptTokens = (usage.input ?? 0) + (usage.cacheRead ?? 0) + (usage.cacheWrite ?? 0);
    if (promptTokens > 0) return ((usage.cacheRead ?? 0) / promptTokens) * 100;
    break;
  }
  return undefined;
}
