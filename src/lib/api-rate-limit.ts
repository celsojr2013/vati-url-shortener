import { createClient, type RedisClientType } from "redis";

type RateLimitResult = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetSeconds: number;
  unavailable?: boolean;
};

type MemoryEntry = { count: number; resetAt: number };
const memoryLimits = new Map<string, MemoryEntry>();

const globalForRedis = globalThis as unknown as { apiRateLimitRedis?: RedisClientType };

function configuration(limitVariable: "API_RATE_LIMIT_MAX" | "API_AUTH_RATE_LIMIT_MAX", defaultLimit: number) {
  const configuredLimit = Number(process.env[limitVariable] ?? defaultLimit);
  const configuredWindow = Number(process.env.API_RATE_LIMIT_WINDOW_SECONDS ?? 60);
  const limit = Number.isFinite(configuredLimit) ? Math.max(1, Math.floor(configuredLimit)) : defaultLimit;
  const windowSeconds = Number.isFinite(configuredWindow) ? Math.max(1, Math.floor(configuredWindow)) : 60;
  return { limit, windowSeconds };
}

function timeoutMilliseconds() {
  const configured = Number(process.env.API_RATE_LIMIT_TIMEOUT_MS ?? 1_000);
  return Number.isFinite(configured) ? Math.min(5_000, Math.max(100, Math.floor(configured))) : 1_000;
}

async function withTimeout<T>(operation: Promise<T>, milliseconds: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      operation,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("Timeout do Redis")), milliseconds);
      }),
    ]);
  } finally {
    if (timer) clearTimeout(timer);
  }
}

async function redisClient() {
  if (!process.env.REDIS_URL) return null;
  const client = globalForRedis.apiRateLimitRedis ?? createClient({
    url: process.env.REDIS_URL,
    disableOfflineQueue: true,
    socket: { connectTimeout: timeoutMilliseconds(), reconnectStrategy: false },
  });
  if (!globalForRedis.apiRateLimitRedis) {
    client.on("error", () => undefined);
    globalForRedis.apiRateLimitRedis = client;
  }
  if (!client.isOpen) await withTimeout(client.connect(), timeoutMilliseconds());
  return client;
}

function enforceInMemory(key: string, limit: number, windowSeconds: number): RateLimitResult {
  const now = Date.now();
  const existing = memoryLimits.get(key);
  const entry = !existing || existing.resetAt <= now
    ? { count: 0, resetAt: now + windowSeconds * 1000 }
    : existing;
  entry.count += 1;
  memoryLimits.set(key, entry);
  return {
    allowed: entry.count <= limit,
    limit,
    remaining: Math.max(0, limit - entry.count),
    resetSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
  };
}

async function enforceRateLimit(
  namespace: "auth" | "key",
  key: string,
  limitVariable: "API_RATE_LIMIT_MAX" | "API_AUTH_RATE_LIMIT_MAX",
  defaultLimit: number,
): Promise<RateLimitResult> {
  const { limit, windowSeconds } = configuration(limitVariable, defaultLimit);
  try {
    const client = await redisClient();
    if (!client) {
      if (process.env.NODE_ENV === "production") {
        return { allowed: false, limit, remaining: 0, resetSeconds: 1, unavailable: true };
      }
      return enforceInMemory(`${namespace}:${key}`, limit, windowSeconds);
    }

    const script = `
      local count = redis.call('INCR', KEYS[1])
      if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
      local ttl = redis.call('TTL', KEYS[1])
      return {count, ttl}
    `;
    const result = await withTimeout(
      client.sendCommand(["EVAL", script, "1", `vati:api:rate:${namespace}:${key}`, String(windowSeconds)]),
      timeoutMilliseconds(),
    );
    if (!Array.isArray(result) || result.length < 2) throw new Error("Resposta inválida do Redis");
    const count = Number(result[0]);
    const ttl = Number(result[1]);
    if (!Number.isFinite(count) || !Number.isFinite(ttl)) throw new Error("Resposta inválida do Redis");
    return {
      allowed: count <= limit,
      limit,
      remaining: Math.max(0, limit - count),
      resetSeconds: Math.max(1, ttl),
    };
  } catch {
    if (process.env.NODE_ENV === "production") {
      return { allowed: false, limit, remaining: 0, resetSeconds: 1, unavailable: true };
    }
    return enforceInMemory(`${namespace}:${key}`, limit, windowSeconds);
  }
}

export function enforceApiRateLimit(apiKeyId: string) {
  return enforceRateLimit("key", apiKeyId, "API_RATE_LIMIT_MAX", 100);
}

export function enforceApiAuthenticationRateLimit(originHash: string) {
  return enforceRateLimit("auth", originHash, "API_AUTH_RATE_LIMIT_MAX", 300);
}
