import { NextRequest, NextResponse } from "next/server";
import { createSession, SESSION_COOKIE } from "@/lib/auth";
import { ensurePairing } from "@/lib/pairing";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";
import { verifyLogin } from "@/lib/passwords";
import {
  assertLoginAllowed,
  clearLoginFailures,
  recordLoginFailure,
} from "@/lib/rate-limit";
import { displayName, normalizeUsername } from "@/lib/users";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const body = await readJson<{ username?: string; password?: string }>(request);
    const attempted = normalizeUsername(body.username ?? "");
    await assertLoginAllowed(attempted);
    const username = await verifyLogin(body.username ?? "", body.password ?? "");
    if (!username) {
      await recordLoginFailure(attempted);
      return NextResponse.json({ error: "帳號或密碼不正確" }, { status: 401 });
    }

    await clearLoginFailures(username);
    await ensurePairing();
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
