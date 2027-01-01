import {
  getSessionUsername,
  readSessionCookie,
} from "@/lib/auth";
import { getAssignedMessage, getOwnMessage } from "@/lib/messages";
import { hasCustomPassword } from "@/lib/passwords";
import { ensureMembers } from "@/lib/members";
import { ensurePairing } from "@/lib/pairing";
import { json, withApi } from "@/lib/request";
import { isAdmin } from "@/lib/auth";
import { displayName } from "@/lib/users";

export async function GET() {
  return withApi(async () => {
    const username = await getSessionUsername(await readSessionCookie());
    if (!username) {
      return json({ authenticated: false });
    }

    await ensureMembers();
    await ensurePairing();
    const [ownMessage, assigned, customPassword] = await Promise.all([
      getOwnMessage(username),
      getAssignedMessage(username),
      hasCustomPassword(username),
    ]);

    return json({
      authenticated: true,
      username,
      displayName: displayName(username),
      isAdmin: isAdmin(username),
      hasCustomPassword: customPassword,
      ownMessage,
      assignedMessage: assigned.body,
      assignedUpdatedAt: assigned.updatedAt,
    });
  });
}
