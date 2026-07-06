import type { QuotaAdapter, QuotaAdapterContext, QuotaStatus } from "./types.js";

const TTL_OK_MS = 60_000;
const TTL_RETRY_MS = 15_000;
const STALE_FAILURE_LIMIT = 3;

/**
 * Wraps an adapter with an in-memory TTL cache and in-flight dedup, so
 * per-message status updates don't hit provider endpoints on every turn.
 * After STALE_FAILURE_LIMIT consecutive refresh failures the cached
 * status is served with `stale: true`.
 */
export function withQuotaCache(adapter: QuotaAdapter): QuotaAdapter {
  let cached: QuotaStatus | undefined;
  let lastAttemptAt = 0;
  let failures = 0;
  let inflight: Promise<QuotaStatus | undefined> | undefined;

  function onFailure(): QuotaStatus | undefined {
    failures++;
    if (cached && failures >= STALE_FAILURE_LIMIT) cached = { ...cached, stale: true };
    return cached;
  }

  return {
    provider: adapter.provider,
    async getQuota(ctx: QuotaAdapterContext): Promise<QuotaStatus | undefined> {
      const ttl = failures > 0 ? TTL_RETRY_MS : TTL_OK_MS;
      if (Date.now() - lastAttemptAt < ttl) return cached;
      if (inflight) return inflight;

      lastAttemptAt = Date.now();
      inflight = adapter
        .getQuota(ctx)
        .then((status) => {
          if (!status) return onFailure();
          failures = 0;
          cached = status;
          return cached;
        })
        .catch((error: unknown) => {
          const fallback = onFailure();
          if (fallback) return fallback;
          throw error;
        })
        .finally(() => {
          inflight = undefined;
        });
      return inflight;
    },
  };
}
