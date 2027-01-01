import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { markJoined } from "@/lib/game";
import { ensureMembers } from "@/lib/members";
import { gameStatus } from "@/lib/game";
import { ensurePairing } from "@/lib/pairing";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";
import { assertLoginRate } from "@/lib/login-guard";
import { verifyLogin } from "@/lib/passwords";
import { displayName } from "@/lib/users";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    await assertLoginRate();
    const body = await readJson<{ username?: string; password?: string }>(request);
    await ensureMembers();
    const username = await verifyLogin(body.username ?? "", body.password ?? "");
    if (!username) {
      return NextResponse.json({ error: "帳號或密碼不正確" }, { status: 401 });
    }

    await markJoined(username);
    if ((await gameStatus()).started) {
      await ensurePairing();
    }
    const token = await createSession(username);
    const response = NextResponse.json({
      ok: true,
      username,
      displayName: displayName(username),
    });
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
