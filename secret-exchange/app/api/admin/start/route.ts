import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { gameStatus, startGame } from "@/lib/game";
import { matchesSecret, secretConfigured } from "@/lib/gates";
import { takeHostPasswordAttempt } from "@/lib/login-guard";
import { ensurePairing } from "@/lib/pairing";
import { assertSameOriginMutation, json, readJson, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    await requireUser();
    const body = await readJson<{ hostPassword?: string }>(request);
    if (!secretConfigured("QUIET_RING_HOST_PASSWORD")) {
      return json({ error: "尚未設定主持人密碼" }, { status: 503 });
    }
    if (!(await takeHostPasswordAttempt())) {
      return json({ error: "嘗試次數過多，請稍後再試" }, { status: 429 });
    }
    if (!matchesSecret(body.hostPassword ?? "", "QUIET_RING_HOST_PASSWORD")) {
      return json({ error: "主持人密碼不正確" }, { status: 403 });
    }
    const game = await gameStatus();
    if (game.started) {
      return json({ ok: true });
    }
    if (game.joinedCount < 2) {
      return json({ error: "至少要有兩人登入才能開始" }, { status: 409 });
    }
    await startGame();
    await ensurePairing();
    return json({ ok: true });
  });
}
