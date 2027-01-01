import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE, requireUser } from "@/lib/auth";
import { clearAllGameData, isHost } from "@/lib/game";
import { assertSameOriginMutation, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const username = await requireUser();
    if (!(await isHost(username))) {
      return NextResponse.json(
        { error: "只有第一位登入的人可以重啟" },
        { status: 403 },
      );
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
