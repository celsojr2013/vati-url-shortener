import { afterEach, describe, expect, it, vi } from "vitest";
import { enforceApiRateLimit } from "./api-rate-limit";

describe("rate limiting em produção", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("falha rapidamente e de forma fechada quando o Redis está indisponível", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("REDIS_URL", "redis://127.0.0.1:1");
    vi.stubEnv("API_RATE_LIMIT_TIMEOUT_MS", "100");

    const startedAt = performance.now();
    const result = await enforceApiRateLimit("redis-indisponivel");

    expect(result).toMatchObject({ allowed: false, unavailable: true });
    expect(performance.now() - startedAt).toBeLessThan(1_500);
  });
});
