import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { gameStatus, isHost } from "@/lib/game";
import { getAssignedMessage, saveMessage } from "@/lib/messages";
import { assertSameOriginMutation, json, readJson, withApi } from "@/lib/request";

export async function PUT(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const username = await requireUser();
    if (await isHost(username)) {
      return json({ error: "第一位登入的人不能留言" }, { status: 403 });
    }
    const game = await gameStatus();
    if (!game.started) {
      return json({ error: "開始之後才能留言" }, { status: 409 });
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
