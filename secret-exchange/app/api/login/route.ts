import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { markJoined, rememberHost } from "@/lib/game";
import { claimSeat } from "@/lib/members";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const body = await readJson<{ username?: string; password?: string }>(request);
    const claimed = await claimSeat(body.username ?? "", body.password ?? "");
    if (!claimed.ok) {
      const error =
        claimed.reason === "closed"
          ? "遊戲已開始，這個名字不能加入"
          : "帳號或密碼不正確";
      return NextResponse.json({ error }, { status: 401 });
    }

    await rememberHost(claimed.username);
    await markJoined(claimed.username);
    const token = await createSession(claimed.username);
    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: SESSION_COOKIE,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 30 * 24 * 60 * 60,
    });
    return response;
  });
}
