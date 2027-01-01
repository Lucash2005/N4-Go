import { withTransaction, sql } from "@/lib/db";
import { allowNewName } from "@/lib/login-guard";
import { hashPassword, isUsablePassword, passwordMatches } from "@/lib/passwords";
import {
  cleanDisplayName,
  isAllowedName,
  normalizeUsername,
  type Username,
} from "@/lib/users";

export type ClaimResult =
  | { ok: true; username: Username }
  | { ok: false; reason: "invalid" | "bad_password" | "closed" };

export async function memberNames(): Promise<Username[]> {
  const rows = await sql<{ username: string }>(
    "select username from credentials order by username",
  );
  return rows.map((row) => row.username);
}

export async function participantNames(): Promise<Username[]> {
  const rows = await sql<{ username: string }>(
    `select c.username
     from credentials c
     left join game_state g on g.id = 1
     where g.host is null or c.username <> g.host
     order by c.username`,
  );
  return rows.map((row) => row.username);
}

export async function isMember(username: string): Promise<boolean> {
  const rows = await sql<{ username: string }>(
    "select username from credentials where username = $1",
    [username],
  );
  return rows.length > 0;
}

export async function claimSeat(rawName: string, password: string): Promise<ClaimResult> {
  if (!isAllowedName(rawName) || !isUsablePassword(password)) {
    return { ok: false, reason: "invalid" };
  }
  const username = normalizeUsername(rawName);
  const display = cleanDisplayName(rawName);
  const passwordHash = await hashPassword(password);
  if (!(await isMember(username))) {
    const started = await sql<{ started_at: string | null }>(
      "select started_at::text as started_at from game_state where id = 1",
    );
    if (started[0]?.started_at) return { ok: false, reason: "closed" };
    if (!(await allowNewName())) return { ok: false, reason: "closed" };
  }

  return withTransaction(async (query) => {
    await query("select pg_advisory_xact_lock(7272742)");
    const existing = await query<{ username: string; password_hash: string | null }>(
      "select username, password_hash from credentials where username = $1",
      [username],
    );
    if (existing[0]) {
      const stored = existing[0].password_hash;
      if (!stored || !(await passwordMatches(password, stored))) {
        return { ok: false, reason: "bad_password" };
      }
      return { ok: true, username: existing[0].username };
    }

    const state = await query<{ started_at: string | null }>(
      "select started_at::text as started_at from game_state where id = 1",
    );
    if (state[0]?.started_at) return { ok: false, reason: "closed" };

    await query(
      `insert into credentials (username, display_name, password_hash, joined_at)
       values ($1, $2, $3, now())`,
      [username, display, passwordHash],
    );
    await query(
      `insert into messages (username, body)
       values ($1, '')
       on conflict (username) do nothing`,
      [username],
    );
    return { ok: true, username };
  });
}
