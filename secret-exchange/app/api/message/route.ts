import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { gameStatus } from "@/lib/game";
import { getAssignedMessage, saveMessage } from "@/lib/messages";
import { assertSameOriginMutation, json, readJson, withApi } from "@/lib/request";

export async function PUT(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const username = await requireUser();
    const game = await gameStatus();
    if (!game.started) {
      return json({ error: "四人都登入後才能開始" }, { status: 409 });
    }
    const body = await readJson<{ body?: string }>(request);
    const saved = await saveMessage(username, body.body ?? "");
    const assigned = await getAssignedMessage(username);
    return json({
      ok: true,
      ownMessage: saved,
      assignedMessage: assigned.body,
      assignedUpdatedAt: assigned.updatedAt,
    });
  });
}
