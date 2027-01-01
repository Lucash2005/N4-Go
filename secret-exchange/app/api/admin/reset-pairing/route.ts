import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, requireUser } from "@/lib/auth";
import { clearAllGameData } from "@/lib/game";
import { matchesSecret, secretConfigured } from "@/lib/gates";
import { takeHostPasswordAttempt } from "@/lib/login-guard";
import { assertSameOriginMutation, readJson, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    await requireUser();
    const body = await readJson<{ hostPassword?: string }>(request);
    if (!secretConfigured("QUIET_RING_HOST_PASSWORD")) {
      return NextResponse.json({ error: "尚未設定主持人密碼" }, { status: 503 });
    }
    if (!(await takeHostPasswordAttempt())) {
      return NextResponse.json({ error: "嘗試次數過多，請稍後再試" }, { status: 429 });
    }
    if (!matchesSecret(body.hostPassword ?? "", "QUIET_RING_HOST_PASSWORD")) {
      return NextResponse.json({ error: "主持人密碼不正確" }, { status: 403 });
    }
    await clearAllGameData();
    const response = NextResponse.json({ ok: true, message: "已清除所有資料" });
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
