import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE,
  destroySession,
  readSessionCookie,
} from "@/lib/auth";
import { assertSameOriginMutation, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    await destroySession(await readSessionCookie());
    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: SESSION_COOKIE,
      value: "",
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 0,
    });
    return response;
  });
}
