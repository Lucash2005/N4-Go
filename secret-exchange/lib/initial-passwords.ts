import { hashPassword } from "@/lib/passwords";
import { sql } from "@/lib/db";
import { USERS, type Username } from "@/lib/users";

const ENV_BY_USER: Record<Username, string> = {
  paul: "QUIET_RING_PAUL_PASSWORD",
  wenchi: "QUIET_RING_WENCHI_PASSWORD",
  joanne: "QUIET_RING_JOANNE_PASSWORD",
  lucas: "QUIET_RING_LUCAS_PASSWORD",
};

export function initialPasswordEnvName(username: Username): string {
  return ENV_BY_USER[username];
}

export async function ensureInitialPasswords(): Promise<void> {
  for (const username of USERS) {
    const password = process.env[ENV_BY_USER[username]]?.trim() ?? "";
    if (password.length < 8 || password.length > 72) continue;

    const rows = await sql<{ password_hash: string | null }>(
      "select password_hash from credentials where username = $1",
      [username],
    );
    if (rows[0]?.password_hash) continue;

    const passwordHash = await hashPassword(password);
    await sql(
      `update credentials
       set password_hash = $2, updated_at = now()
       where username = $1 and password_hash is null`,
      [username, passwordHash],
    );
  }
}
