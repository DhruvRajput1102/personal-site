import crypto from "node:crypto";
import { NextRequest } from "next/server";

// Firebase Hosting / App Hosting CDN forwards only the `__session` cookie to origin.
export const ADMIN_COOKIE_NAME = "__session";
const SESSION_TTL_SECONDS = 12 * 60 * 60; // 12 hours
export const OTP_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const OTP_MAX_ATTEMPTS = 5;

function getAdminSecret(): string | null {
  const s = (process.env.ADMIN_PASSCODE || process.env.STATUS_API_SECRET)?.trim();
  return s && s.length >= 8 ? s : null;
}

function getSigningKey(): string | null {
  const base = getAdminSecret();
  if (!base) return null;
  return crypto.createHash("sha256").update(`dhruv-admin-hmac:${base}`).digest("hex");
}

export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export function verifyAdminPasscode(candidate: string): boolean {
  const expected = getAdminSecret();
  if (!expected || !candidate) return false;
  return safeEqual(candidate.trim(), expected);
}

export function hashOtp(challengeId: string, code: string): string {
  const key = getSigningKey() || "fallback";
  return crypto.createHmac("sha256", key).update(`${challengeId}:${code}`).digest("hex");
}

export function createOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function createAdminSessionToken(): string | null {
  const key = getSigningKey();
  if (!key) return null;
  const exp = Math.floor(Date.now() / 1000) + SESSION_TTL_SECONDS;
  const nonce = crypto.randomBytes(12).toString("hex");
  const payload = `${exp}.${nonce}`;
  const sig = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyAdminSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const key = getSigningKey();
  if (!key) return false;
  const parts = token.split(".");
  if (parts.length !== 3) return false;
  const [expStr, nonce, sig] = parts;
  if (!expStr || !nonce || !sig) return false;
  const exp = Number.parseInt(expStr, 10);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) return false;
  const payload = `${expStr}.${nonce}`;
  const expectedSig = crypto.createHmac("sha256", key).update(payload).digest("base64url");
  return safeEqual(sig, expectedSig);
}

export function isAdminAuthenticated(request: NextRequest): boolean {
  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  return verifyAdminSessionToken(token);
}

export function isCronAuthorized(request: NextRequest): boolean {
  const secret = (process.env.DIGEST_API_SECRET || process.env.STATUS_API_SECRET)?.trim();
  if (!secret) return false;
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return false;
  return safeEqual(token, secret);
}

export async function sendAdminOtpEmail(code: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) return false;

  const toEmail = process.env.NOTIFY_TO_EMAIL?.trim() || "rajputdhruv07@gmail.com";
  const fromEmail =
    process.env.RESEND_FROM_EMAIL?.trim() || "Dhruv AI Twin <twin@mail.dhruvrajput.dev>";

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject: `${code} — dhruvrajput.dev Admin 2FA Code`,
        text: [
          `Your one-time verification code for https://dhruvrajput.dev/admin is:`,
          "",
          `    ${code}`,
          "",
          "This code expires in 5 minutes and can only be used once.",
          "If you did not request this login, you can safely ignore this email.",
        ].join("\n"),
      }),
    });

    if (!res.ok) {
      console.error("Admin OTP email failed:", res.status);
      return false;
    }
    return true;
  } catch (err) {
    console.error("Admin OTP email error:", err);
    return false;
  }
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  };
}

export const ADMIN_NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, no-cache, max-age=0, must-revalidate",
  Vary: "Cookie",
} as const;
