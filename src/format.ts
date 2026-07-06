import type { QuotaStatus, QuotaWindow } from "./quota/types.js";

export type StatusSnapshot = {
  provider?: string;
  model?: string;
  thinkingLevel?: string;
  context?: {
    tokens?: number;
    maxTokens?: number;
  };
  sessionCost?: number;
  quota?: QuotaStatus;
};

export function formatStatusline(snapshot: StatusSnapshot): string {
  const parts: string[] = [];

  const model = compactModel(snapshot.model);
  const modelPart = snapshot.provider && model ? `${snapshot.provider}/${model}` : snapshot.provider || model;
  if (modelPart) parts.push(formatModelPart(modelPart, snapshot.thinkingLevel));

  if (snapshot.context?.tokens) {
    parts.push(formatContext(snapshot.context.tokens, snapshot.context.maxTokens));
  }

  if (typeof snapshot.sessionCost === "number" && snapshot.sessionCost > 0) {
    parts.push(`$${snapshot.sessionCost.toFixed(snapshot.sessionCost < 0.01 ? 4 : 3)}`);
  }

  if (snapshot.quota?.windows.length || snapshot.quota?.error) {
    parts.push(formatQuota(snapshot.quota));
  }

  return parts.join(" · ");
}

function compactModel(model: string | undefined): string | undefined {
  if (!model) return undefined;
  return model.replace(/^models\//, "");
}

function formatModelPart(modelPart: string, thinkingLevel: string | undefined): string {
  if (!thinkingLevel || thinkingLevel === "off") return modelPart;
  return `${modelPart} (${thinkingLevel})`;
}

function formatContext(tokens: number, maxTokens: number | undefined): string {
  if (maxTokens && maxTokens > 0) {
    const percent = (tokens / maxTokens) * 100;
    return `${formatPercentValue(percent)}/${formatNumber(maxTokens)}`;
  }
  return formatNumber(tokens);
}

function formatQuota(quota: QuotaStatus): string {
  if (quota.error) return quota.error;
  if (!quota.windows.length) return "";
  return quota.windows.map(formatQuotaWindow).join(" | ");
}

function formatQuotaWindow(window: QuotaWindow): string {
  const reset = window.resetsAt ? ` ↺ ${formatResetCountdown(window.resetsAt)}` : "";
  return `${window.label}: ${formatPercent(window.percentRemaining)}${reset}`;
}

function formatResetCountdown(resetsAt: Date): string {
  const totalSeconds = Math.max(0, Math.round((resetsAt.getTime() - Date.now()) / 1000));
  const days = Math.floor(totalSeconds / 86_400);
  const hours = Math.floor((totalSeconds % 86_400) / 3_600);
  const minutes = Math.floor((totalSeconds % 3_600) / 60);
  const seconds = totalSeconds % 60;
  if (days > 0) return `${days}d${hours}h`;
  if (hours > 0) return `${hours}h${minutes}m`;
  if (minutes > 0) return `${minutes}m`;
  return `${seconds}s`;
}

function formatPercent(value: number): string {
  const clamped = Math.max(0, Math.min(100, value));
  if (Number.isInteger(clamped)) return `${clamped}%`;
  return formatPercentValue(clamped);
}

function formatPercentValue(value: number): string {
  return value >= 1 ? `${value.toFixed(1)}%` : `${value.toFixed(2)}%`;
}

function formatNumber(value: number): string {
  if (value >= 1_000_000) return `${trimFixed(value / 1_000_000)}m`;
  if (value >= 1_000) return `${trimFixed(value / 1_000)}k`;
  return String(Math.round(value));
}

function trimFixed(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1);
}
