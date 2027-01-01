import { withTransaction, sql } from "@/lib/db";
import {
  cleanDisplayName,
  isAllowedName,
  normalizeUsername,
  type Username,
} from "@/lib/users";

const SEAT_COUNT = 4;

export async function memberNames(): Promise<Username[]> {
  const rows = await sql<{ username: string }>(
    "select username from credentials order by username",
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

export async function claimSeat(rawName: string): Promise<Username | null> {
  if (!isAllowedName(rawName)) return null;
  const username = normalizeUsername(rawName);
  const display = cleanDisplayName(rawName);

  return withTransaction(async (query) => {
    await query("select pg_advisory_xact_lock(7272742)");
    const existing = await query<{ username: string }>(
      "select username from credentials where username = $1",
      [username],
    );
    if (existing[0]) return existing[0].username;

    const counted = await query<{ count: string }>(
      "select count(*)::text as count from credentials",
    );
    if (Number(counted[0]?.count ?? 0) >= SEAT_COUNT) return null;

    await query(
      `insert into credentials (username, display_name, password_hash, joined_at)
       values ($1, $2, null, now())`,
      [username, display],
    );
    await query(
      `insert into messages (username, body)
       values ($1, '')
       on conflict (username) do nothing`,
      [username],
    );
    return username;
  });
}
