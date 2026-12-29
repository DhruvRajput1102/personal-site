import { NextRequest, NextResponse } from "next/server";
import { isCronAuthorized } from "@/lib/admin-auth";
import { sendDailyDigestToDiscord } from "@/lib/digest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const result = await sendDailyDigestToDiscord();
    return NextResponse.json(result, { status: result.sent ? 200 : 500 });
  } catch (err) {
    console.error("POST /api/digest failed:", err);
    return NextResponse.json({ error: "Failed to send daily digest." }, { status: 500 });
  }
}
