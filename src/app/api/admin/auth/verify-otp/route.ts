import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  ADMIN_NO_STORE_HEADERS,
  OTP_MAX_ATTEMPTS,
  adminCookieOptions,
  createAdminSessionToken,
  hashOtp,
  safeEqual,
} from "@/lib/admin-auth";
import { getFirestoreDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { challengeId?: unknown; code?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const challengeId = typeof body.challengeId === "string" ? body.challengeId.trim() : "";
  const code = typeof body.code === "string" ? body.code.replace(/\D/g, "") : "";

  if (!challengeId || code.length !== 6) {
    return NextResponse.json({ error: "Enter the 6-digit verification code." }, { status: 400 });
  }

  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ error: "Firestore is unavailable." }, { status: 503 });
  }

  const ref = db.collection("admin_otp_challenges").doc(challengeId);
  const snap = await ref.get();
  if (!snap.exists) {
    return NextResponse.json({ error: "Verification code expired or already used." }, { status: 401 });
  }

  const data = snap.data() as { codeHash?: string; expiresAt?: number; attempts?: number };
  const attempts = data.attempts ?? 0;

  if (!data.expiresAt || Date.now() > data.expiresAt || attempts >= OTP_MAX_ATTEMPTS) {
    await ref.delete();
    return NextResponse.json({ error: "Verification code expired. Please sign in again." }, { status: 401 });
  }

  const expectedHash = data.codeHash ?? "";
  const providedHash = hashOtp(challengeId, code);
  if (!safeEqual(providedHash, expectedHash)) {
    await ref.update({ attempts: attempts + 1 });
    return NextResponse.json(
      { error: `Invalid code. ${Math.max(0, OTP_MAX_ATTEMPTS - attempts - 1)} attempts left.` },
      { status: 401 },
    );
  }

  // Single-use OTP: delete immediately upon verification
  await ref.delete();

  const token = createAdminSessionToken();
  if (!token) {
    return NextResponse.json({ error: "Session signing unavailable." }, { status: 500 });
  }

  const res = NextResponse.json({ authenticated: true }, { headers: ADMIN_NO_STORE_HEADERS });
  res.cookies.set(ADMIN_COOKIE_NAME, token, adminCookieOptions());
  return res;
}
