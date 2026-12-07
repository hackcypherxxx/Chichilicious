import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import crypto from "node:crypto";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: number;
}

type BucketKey = "public_form" | "admin_auth" | "media_upload" | "ai_vision" | "webhook";

const LIMITS: Record<BucketKey, { requests: number; windowSeconds: number }> = {
  public_form: { requests: 8, windowSeconds: 600 }, // 8 per 10 mins
  admin_auth: { requests: 10, windowSeconds: 900 }, // 10 per 15 mins
  media_upload: { requests: 60, windowSeconds: 600 }, // 60 per 10 mins
  ai_vision: { requests: 30, windowSeconds: 600 }, // 30 per 10 mins
  webhook: { requests: 120, windowSeconds: 60 }, // 120 per min
};

// Local development / unit test fallback store
const memoryWindows = new Map<string, { count: number; resetAt: number }>();

let redisClient: Redis | null = null;
const limiters = new Map<BucketKey, Ratelimit>();

function getUpstashLimiter(bucket: BucketKey): Ratelimit | null {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;

  if (!redisClient) {
    redisClient = new Redis({ url, token });
  }
  const existing = limiters.get(bucket);
  if (existing) return existing;

  const cfg = LIMITS[bucket];
  const limiter = new Ratelimit({
    redis: redisClient,
    limiter: Ratelimit.slidingWindow(cfg.requests, `${cfg.windowSeconds} s`),
    prefix: `chichilicious:rl:${bucket}`,
  });
  limiters.set(bucket, limiter);
  return limiter;
}

export function hashIdentifier(raw: string): string {
  const salt = process.env.AUTH_SECRET || "local-dev-salt";
  return crypto.createHmac("sha256", salt).update(raw).digest("hex").slice(0, 32);
}

export async function checkRateLimit(
  bucket: BucketKey,
  identifier: string
): Promise<RateLimitResult> {
  const hashed = hashIdentifier(identifier);
  const upstash = getUpstashLimiter(bucket);

  if (upstash) {
    const res = await upstash.limit(hashed);
    return {
      allowed: res.success,
      remaining: res.remaining,
      resetAt: res.reset,
    };
  }

  // Sliding window fallback for local dev / CI without Upstash credentials
  const cfg = LIMITS[bucket];
  const now = Date.now();
  const key = `${bucket}:${hashed}`;
  const current = memoryWindows.get(key);

  if (!current || current.resetAt <= now) {
    const resetAt = now + cfg.windowSeconds * 1000;
    memoryWindows.set(key, { count: 1, resetAt });
    return { allowed: true, remaining: cfg.requests - 1, resetAt };
  }

  if (current.count >= cfg.requests) {
    return { allowed: false, remaining: 0, resetAt: current.resetAt };
  }

  current.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, cfg.requests - current.count),
    resetAt: current.resetAt,
  };
}
