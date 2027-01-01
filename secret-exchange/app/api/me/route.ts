import {
  getSessionUsername,
  readSessionCookie,
} from "@/lib/auth";
import { getAssignedMessage, getOwnMessage } from "@/lib/messages";
import { gameStatus } from "@/lib/game";
import { ensureMembers } from "@/lib/members";
import { ensurePairing } from "@/lib/pairing";
import { markJoined } from "@/lib/game";
import { json, withApi } from "@/lib/request";
import { isAdmin } from "@/lib/auth";

export async function GET() {
  return withApi(async () => {
    const username = await getSessionUsername(await readSessionCookie());
    if (!username) {
      return json({ authenticated: false });
    }

    await ensureMembers();
    await markJoined(username);
    const game = await gameStatus();
    if (game.started) {
      await ensurePairing();
    }
    if (!game.started) {
      return json({
        authenticated: true,
        isAdmin: isAdmin(username),
        gameStarted: false,
        joinedCount: game.joinedCount,
        memberCount: game.memberCount,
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
      isAdmin: isAdmin(username),
      gameStarted: true,
      joinedCount: game.joinedCount,
      memberCount: game.memberCount,
      ownMessage,
      assignedMessage: assigned.body,
      assignedUpdatedAt: assigned.updatedAt,
    });
  });
}
