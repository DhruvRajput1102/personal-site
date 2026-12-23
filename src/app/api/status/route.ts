import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getLiveStatus, isValidStatusKey, setLiveStatus } from "@/lib/live-status";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function isAuthorized(request: NextRequest, expectedSecret: string): boolean {
  const authHeader = request.headers.get("authorization") ?? "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
  if (!token || token.length !== expectedSecret.length) return false;
  return crypto.timingSafeEqual(Buffer.from(token), Buffer.from(expectedSecret));
}

export async function GET() {
  const status = await getLiveStatus();
  return NextResponse.json(status, {
    headers: { "Cache-Control": "no-store, max-age=0" },
  });
}

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.STATUS_API_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "STATUS_API_SECRET is not configured on the server." },
      { status: 503 },
    );
  }

  if (!isAuthorized(request, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { status?: unknown; label?: unknown; note?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  if (!isValidStatusKey(body.status)) {
    return NextResponse.json(
      { error: "Invalid status. Use one of: work, gym, building, home, custom." },
      { status: 400 },
    );
  }

  const updated = await setLiveStatus({
    status: body.status,
    label: typeof body.label === "string" ? body.label : undefined,
    note: typeof body.note === "string" ? body.note : null,
  });

  if (!updated) {
    return NextResponse.json(
      { error: "Firestore is unavailable." },
      { status: 503 },
    );
  }

  return NextResponse.json(updated);
}
