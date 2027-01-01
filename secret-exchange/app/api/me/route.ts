import {
  getSessionUsername,
  readSessionCookie,
} from "@/lib/auth";
import { getAssignedMessage, getOwnMessage } from "@/lib/messages";
import { gameStatus, isHost, markJoined } from "@/lib/game";
import { ensurePairing } from "@/lib/pairing";
import { json, withApi } from "@/lib/request";

export async function GET() {
  return withApi(async () => {
    const username = await getSessionUsername(await readSessionCookie());
    if (!username) {
      return json({ authenticated: false });
    }

    await markJoined(username);
    const game = await gameStatus();
    const host = await isHost(username);
    if (game.started) {
      await ensurePairing();
    }
    if (!game.started) {
      return json({
        authenticated: true,
        isHost: host,
        gameStarted: false,
        joinedCount: game.joinedCount,
        resetUsed: game.resetUsed,
        ownMessage: "",
        assignedMessage: "",
        assignedUpdatedAt: null,
      });
    }

    const [ownMessage, assigned] = await Promise.all([
      getOwnMessage(username),
      getAssignedMessage(username),
    ]);

    return json({
      authenticated: true,
      isHost: host,
      gameStarted: true,
      joinedCount: game.joinedCount,
      resetUsed: game.resetUsed,
      ownMessage,
      assignedMessage: assigned.body,
      assignedUpdatedAt: assigned.updatedAt,
    });
  });
}
