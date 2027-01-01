import { NextRequest } from "next/server";
import { isAdmin, requireUser } from "@/lib/auth";
import { gameStatus } from "@/lib/game";
import { resetPairing } from "@/lib/pairing";
import { assertSameOriginMutation, json, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const username = await requireUser();
    if (!isAdmin(username)) {
      return json({ error: "只有管理者可以重設配對" }, { status: 403 });
    }
    if (!(await gameStatus()).started) {
      return json({ error: "四人都登入後才能開始" }, { status: 409 });
    }
    await resetPairing();
    return json({ ok: true, message: "配對已重新抽籤" });
  });
}
