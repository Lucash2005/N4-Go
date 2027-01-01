import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { markJoined } from "@/lib/game";
import { claimSeat } from "@/lib/members";
import { gameStatus } from "@/lib/game";
import { ensurePairing } from "@/lib/pairing";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";
import { assertLoginRate } from "@/lib/login-guard";
import { verifyPassword } from "@/lib/passwords";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    await assertLoginRate();
    const body = await readJson<{ username?: string; password?: string }>(request);
    const accepted = await verifyPassword(body.username ?? "", body.password ?? "");
    if (!accepted) {
      return NextResponse.json({ error: "帳號或密碼不正確" }, { status: 401 });
    }

    const username = await claimSeat(body.username ?? "");
    if (!username) {
      return NextResponse.json({ error: "四人都已加入，這個名字不能登入" }, { status: 401 });
    }

    await markJoined(username);
    if ((await gameStatus()).started) {
      await ensurePairing();
    }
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
