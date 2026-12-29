import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  OTP_TTL_MS,
  createOtpCode,
  hashOtp,
  sendAdminOtpEmail,
  verifyAdminPasscode,
} from "@/lib/admin-auth";
import { getFirestoreDb } from "@/lib/firebase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: { passcode?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const passcode = typeof body.passcode === "string" ? body.passcode : "";
  if (!verifyAdminPasscode(passcode)) {
    return NextResponse.json({ error: "Invalid admin passcode." }, { status: 401 });
  }

  const db = getFirestoreDb();
  if (!db) {
    return NextResponse.json({ error: "Firestore is unavailable." }, { status: 503 });
  }

  const challengeId = `otp_${crypto.randomBytes(16).toString("hex")}`;
  const code = createOtpCode();
  const codeHash = hashOtp(challengeId, code);
  const expiresAt = Date.now() + OTP_TTL_MS;

  await db.collection("admin_otp_challenges").doc(challengeId).set({
    codeHash,
    expiresAt,
    attempts: 0,
    createdAt: Date.now(),
  });

  const emailed = await sendAdminOtpEmail(code);
  if (!emailed) {
    await db.collection("admin_otp_challenges").doc(challengeId).delete();
    return NextResponse.json(
      { error: "Could not deliver 2FA email code. Check RESEND_API_KEY configuration." },
      { status: 502 },
    );
  }

  return NextResponse.json({
    challengeId,
    expiresInSeconds: Math.floor(OTP_TTL_MS / 1000),
    hint: "A 6-digit verification code was sent to your admin email.",
  });
}
