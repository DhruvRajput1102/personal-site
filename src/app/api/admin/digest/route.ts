import { NextRequest, NextResponse } from "next/server";
import { ADMIN_NO_STORE_HEADERS, isAdminAuthenticated } from "@/lib/admin-auth";
import { sendDailyDigestToDiscord } from "@/lib/digest";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  if (!isAdminAuthenticated(request)) {
    return NextResponse.json(
      { error: "Unauthorized" },
      { status: 401, headers: ADMIN_NO_STORE_HEADERS },
    );
  }

  try {
    const result = await sendDailyDigestToDiscord();
    return NextResponse.json(result, {
      status: result.sent ? 200 : 500,
      headers: ADMIN_NO_STORE_HEADERS,
    });
  } catch (err) {
    console.error("POST /api/admin/digest failed:", err);
    return NextResponse.json(
      { error: "Failed to send digest." },
      { status: 500, headers: ADMIN_NO_STORE_HEADERS },
    );
  }
}
