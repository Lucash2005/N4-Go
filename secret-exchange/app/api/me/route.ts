import {
  getSessionUsername,
  readSessionCookie,
} from "@/lib/auth";
import { getAssignedMessage, getOwnMessage } from "@/lib/messages";
import { ensurePairing } from "@/lib/pairing";
import { json, withApi } from "@/lib/request";
import { displayName } from "@/lib/users";

export async function GET() {
  return withApi(async () => {
    const username = await getSessionUsername(await readSessionCookie());
    if (!username) {
      return json({ authenticated: false });
    }

    await ensurePairing();
    const [ownMessage, assigned] = await Promise.all([
      getOwnMessage(username),
      getAssignedMessage(username),
    ]);

    return json({
      authenticated: true,
      username,
      displayName: displayName(username),
      isAdmin: username === "lucas",
      ownMessage,
      assignedMessage: assigned.body,
      assignedUpdatedAt: assigned.updatedAt,
    });
  });
}
