import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { markJoined, rememberHost } from "@/lib/game";
import {
  clearLoginFailures,
  isLoginLocked,
  recordLoginFailure,
  withPasswordCheck,
} from "@/lib/login-guard";
import { claimSeat } from "@/lib/members";
import { hashPassword } from "@/lib/passwords";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";

const LOGIN_FAILED = "帳號或密碼不正確";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const body = await readJson<{ username?: string; password?: string }>(request);
    const usernameRaw = body.username ?? "";
    const password = body.password ?? "";

    const claimed = await withPasswordCheck(async () => {
      if (await isLoginLocked(usernameRaw)) {
        await hashPassword(password);
        return { ok: false as const, reason: "bad_password" as const };
      }
      return claimSeat(usernameRaw, password);
    });

    if (!claimed.ok) {
      await recordLoginFailure(usernameRaw);
      return NextResponse.json({ error: LOGIN_FAILED }, { status: 401 });
    }

    await clearLoginFailures(claimed.username);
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
