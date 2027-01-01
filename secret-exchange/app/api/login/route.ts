import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { gameStatus, markJoined, rememberHost } from "@/lib/game";
import { claimSeat } from "@/lib/members";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";
import { verifyPassword } from "@/lib/passwords";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const body = await readJson<{ username?: string; password?: string }>(request);
    const accepted = await verifyPassword(body.username ?? "", body.password ?? "");
    if (!accepted) {
      return NextResponse.json({ error: "帳號或密碼不正確" }, { status: 401 });
    }

    const username = await claimSeat(body.username ?? "");
    if (!username) {
      const started = (await gameStatus()).started;
      return NextResponse.json(
        { error: started ? "遊戲已開始，這個名字不能加入" : "這個名字不能登入" },
        { status: 401 },
      );
    }

    await rememberHost(username);
    await markJoined(username);
    const token = await createSession(username);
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
