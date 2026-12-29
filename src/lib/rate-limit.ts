import crypto from "node:crypto";
import { getFirestoreDb } from "./firebase-admin";

interface Bucket {
  timestamps: number[];
}

const WINDOW_MS = 60 * 60 * 1000; // 1 hour
const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_REQUESTS_PER_WINDOW = 20;
const MAX_GLOBAL_DAILY_REQUESTS = 600;
const MAX_TRACKED_IPS = 2000;

const buckets = new Map<string, Bucket>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
  reason?: "visitor_hourly" | "global_daily";
}

function hashKey(raw: string): string {
  return crypto.createHash("sha256").update(raw).digest("hex").slice(0, 24);
}

export function checkRateLimit(key: string): RateLimitResult {
  const now = Date.now();
  const windowStart = now - WINDOW_MS;

  if (buckets.size > MAX_TRACKED_IPS) {
    for (const [k, bucket] of buckets.entries()) {
      const fresh = bucket.timestamps.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        buckets.delete(k);
      } else {
        bucket.timestamps = fresh;
      }
    }
  }

  const bucket = buckets.get(key) ?? { timestamps: [] };
  bucket.timestamps = bucket.timestamps.filter((ts) => ts > windowStart);

  if (bucket.timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    const oldest = bucket.timestamps[0] ?? now;
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    buckets.set(key, bucket);
    return { allowed: false, remaining: 0, retryAfterSeconds, reason: "visitor_hourly" };
  }

  bucket.timestamps.push(now);
  buckets.set(key, bucket);

  return {
    allowed: true,
    remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - bucket.timestamps.length),
    retryAfterSeconds: 0,
  };
}

/**
 * Persistent Firestore-backed rate limit enforcing:
 * 1) Per-visitor hourly limit (by IP + session) so one user cannot burn API quota across cold starts.
 * 2) Global daily safety cap across all visitors.
 * Falls back cleanly to in-memory checkRateLimit if Firestore is unavailable.
 */
export async function checkPersistentRateLimit({
  ip,
  sessionId,
}: {
  ip: string;
  sessionId?: string;
}): Promise<RateLimitResult> {
  const fallbackKey = `${ip}:${sessionId || "anon"}`;
  const memResult = checkRateLimit(fallbackKey);
  if (!memResult.allowed) return memResult;

  const db = getFirestoreDb();
  if (!db) return memResult;

  const now = Date.now();
  const visitorKey = ip !== "unknown" ? `ip_${hashKey(ip)}` : `sess_${hashKey(sessionId || "anon")}`;
  const dayKey = `daily_${new Date(now).toISOString().slice(0, 10)}`;

  const visitorRef = db.collection("twin_rate_limits").doc(visitorKey);
  const dailyRef = db.collection("twin_rate_limits").doc(dayKey);

  try {
    return await db.runTransaction(async (tx) => {
      const [visitorSnap, dailySnap] = await Promise.all([
        tx.get(visitorRef),
        tx.get(dailyRef),
      ]);

      const dailyData = dailySnap.data() as { count?: number; resetAt?: number } | undefined;
      const dailyCount = dailyData?.count ?? 0;
      if (dailyCount >= MAX_GLOBAL_DAILY_REQUESTS) {
        const resetAt = dailyData?.resetAt ?? now + DAY_MS;
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(60, Math.ceil((resetAt - now) / 1000)),
          reason: "global_daily",
        };
      }

      const vData = visitorSnap.data() as { count?: number; windowStart?: number } | undefined;
      const vWindowStart = vData?.windowStart ?? now;
      const expired = now - vWindowStart >= WINDOW_MS;
      const currentCount = expired ? 0 : (vData?.count ?? 0);

      if (currentCount >= MAX_REQUESTS_PER_WINDOW) {
        return {
          allowed: false,
          remaining: 0,
          retryAfterSeconds: Math.max(1, Math.ceil((vWindowStart + WINDOW_MS - now) / 1000)),
          reason: "visitor_hourly",
        };
      }

      const nextCount = currentCount + 1;
      tx.set(
        visitorRef,
        {
          count: nextCount,
          windowStart: expired ? now : vWindowStart,
          updatedAt: now,
        },
        { merge: true },
      );

      tx.set(
        dailyRef,
        {
          count: dailyCount + 1,
          resetAt: dailyData?.resetAt ?? now + DAY_MS,
          updatedAt: now,
        },
        { merge: true },
      );

      return {
        allowed: true,
        remaining: Math.max(0, MAX_REQUESTS_PER_WINDOW - nextCount),
        retryAfterSeconds: 0,
      };
    });
  } catch (err) {
    console.warn("Persistent rate limit check failed, using in-memory fallback:", err);
    return memResult;
  }
}
