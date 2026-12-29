import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, ADMIN_NO_STORE_HEADERS } from "@/lib/admin-auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const res = NextResponse.json({ authenticated: false }, { headers: ADMIN_NO_STORE_HEADERS });
  res.cookies.set(ADMIN_COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });
  return res;
}
