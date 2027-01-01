import { sql } from "@/lib/db";
import { memberNames } from "@/lib/users";

export async function markJoined(username: string): Promise<void> {
  await sql(
    `update credentials
     set joined_at = coalesce(joined_at, now())
     where username = $1`,
    [username],
  );
}

export async function gameStatus(): Promise<{
  started: boolean;
  joinedCount: number;
  memberCount: number;
}> {
  const members = memberNames();
  const rows = await sql<{ count: string }>(
    `select count(*)::text as count
     from credentials
     where joined_at is not null
       and username = any($1::text[])`,
    [members],
  );
  const joinedCount = Number(rows[0]?.count ?? 0);
  return {
    started: members.length === 4 && joinedCount === members.length,
    joinedCount,
    memberCount: members.length,
  };
}
