import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { gameStatus, isHost, markResetUsed } from "@/lib/game";
import { resetPairing } from "@/lib/pairing";
import { assertSameOriginMutation, json, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const username = await requireUser();
    if (!(await isHost(username))) {
      return json({ error: "只有第一位登入的人可以重設配對" }, { status: 403 });
    }
    if (!(await gameStatus()).started) {
      return json({ error: "開始之後才能重設配對" }, { status: 409 });
    }
    if (!(await markResetUsed())) {
      return json({ error: "已經重來過" }, { status: 409 });
    }
    await resetPairing();
    return json({ ok: true, message: "配對已重新抽籤" });
  });
}
