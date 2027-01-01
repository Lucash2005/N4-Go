import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { gameStatus, isHost, startGame } from "@/lib/game";
import { ensurePairing } from "@/lib/pairing";
import { assertSameOriginMutation, json, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const username = await requireUser();
    if (!(await isHost(username))) {
      return json({ error: "只有第一位登入的人可以開始" }, { status: 403 });
    }
    const game = await gameStatus();
    if (game.started) {
      return json({ ok: true });
    }
    if (game.joinedCount < 2) {
      return json({ error: "至少要有兩位參加的人登入才能開始" }, { status: 409 });
    }
    await startGame();
    await ensurePairing();
    return json({ ok: true });
  });
}
