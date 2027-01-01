import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { markJoined, rememberHost } from "@/lib/game";
import { isLoginLocked, takeNameLoginAttempt } from "@/lib/login-guard";
import { claimSeat } from "@/lib/members";
import { hashPassword } from "@/lib/passwords";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";

const LOGIN_FAILED = "帳號或密碼不正確";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const body = await readJson<{ username?: string; password?: string; joinCode?: string }>(request);
    const usernameRaw = body.username ?? "";
    const password = body.password ?? "";
    const joinCode = body.joinCode ?? "";

    if (!(await takeNameLoginAttempt(usernameRaw))) {
      await hashPassword(password || "x");
      return NextResponse.json({ error: LOGIN_FAILED }, { status: 401 });
    }

    const locked = await isLoginLocked(usernameRaw);
    if (locked) await hashPassword(password);
    const claimed = locked
      ? { ok: false as const, reason: "bad_password" as const }
      : await claimSeat(usernameRaw, password, joinCode);

    if (!claimed.ok) {
      if (claimed.reason === "join_code") {
        return NextResponse.json({ error: "參加碼不正確" }, { status: 401 });
      }
      return NextResponse.json({ error: LOGIN_FAILED }, { status: 401 });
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
