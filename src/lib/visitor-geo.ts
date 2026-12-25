import type { NextRequest } from "next/server";

export interface VisitorGeo {
  country: string;
  region: string | null;
  city: string | null;
  geoSource: "cloudflare" | "gcp" | "ipwhois" | "none";
}

function getClientIp(request: NextRequest): string | null {
  const cfIp = request.headers.get("cf-connecting-ip");
  if (cfIp) return cfIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip");
  return realIp ? realIp.trim() : null;
}

function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === "::1" || ip === "localhost" || ip.startsWith("127.")) return true;
  if (ip.startsWith("10.") || ip.startsWith("192.168.")) return true;
  if (/^172\.(1[6-9]|2\d|3[0-1])\./.test(ip)) return true;
  if (ip.startsWith("fc") || ip.startsWith("fd") || ip.startsWith("fe80:")) return true;
  return false;
}

function cleanHeaderValue(val: string | null): string | null {
  if (!val) return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.toUpperCase() === "XX" || trimmed.toUpperCase() === "T1") return null;
  try {
    return decodeURIComponent(trimmed).slice(0, 80);
  } catch {
    return trimmed.slice(0, 80);
  }
}

export function extractReferrerHost(rawReferrer: unknown): string {
  if (typeof rawReferrer !== "string" || !rawReferrer.trim()) return "Direct";
  try {
    const url = new URL(rawReferrer.trim());
    const host = url.hostname.replace(/^www\./i, "").toLowerCase();
    if (!host || host === "dhruvrajput.dev" || host.endsWith(".dhruvrajput.dev")) {
      return "Direct";
    }
    return host.slice(0, 80);
  } catch {
    return "Direct";
  }
}

export function sanitizeFieldKey(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 40) || "unknown";
}

/**
 * Resolves coarse location (City, Region, Country) on the server without ever
 * persisting the raw visitor IP address (privacy-safe under PIPEDA / GDPR).
 */
export async function resolveVisitorGeo(request: NextRequest): Promise<VisitorGeo> {
  // 1. Cloudflare edge headers (zero latency)
  const cfCountry = cleanHeaderValue(request.headers.get("cf-ipcountry"));
  if (cfCountry) {
    return {
      country: cfCountry,
      region: cleanHeaderValue(request.headers.get("cf-region")),
      city: cleanHeaderValue(request.headers.get("cf-ipcity")),
      geoSource: "cloudflare",
    };
  }

  // 2. Google Cloud / Firebase App Hosting edge headers (zero latency)
  const gcpCountry = cleanHeaderValue(
    request.headers.get("x-appengine-country") ?? request.headers.get("x-client-geo-country"),
  );
  if (gcpCountry) {
    return {
      country: gcpCountry,
      region: cleanHeaderValue(
        request.headers.get("x-appengine-region") ?? request.headers.get("x-client-geo-region"),
      ),
      city: cleanHeaderValue(
        request.headers.get("x-appengine-city") ?? request.headers.get("x-client-geo-city"),
      ),
      geoSource: "gcp",
    };
  }

  // 3. Lightweight HTTPS GeoIP fallback (1.8s timeout, IP immediately discarded)
  const ip = getClientIp(request);
  if (!ip || isPrivateOrLocalIp(ip)) {
    return { country: "Unknown", region: null, city: null, geoSource: "none" };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 1800);
  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}?fields=success,country,country_code,region,city`, {
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      return { country: "Unknown", region: null, city: null, geoSource: "none" };
    }
    const data = (await res.json()) as {
      success?: boolean;
      country?: string;
      country_code?: string;
      region?: string;
      city?: string;
    };
    if (!data.success) {
      return { country: "Unknown", region: null, city: null, geoSource: "none" };
    }
    return {
      country: (data.country_code || data.country || "Unknown").slice(0, 60),
      region: data.region ? data.region.slice(0, 80) : null,
      city: data.city ? data.city.slice(0, 80) : null,
      geoSource: "ipwhois",
    };
  } catch {
    return { country: "Unknown", region: null, city: null, geoSource: "none" };
  } finally {
    clearTimeout(timeout);
  }
}
