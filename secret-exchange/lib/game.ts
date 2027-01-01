import { sql } from "@/lib/db";

const SEAT_COUNT = 4;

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
  const rows = await sql<{ members: string; joined: string }>(
    `select
       count(*)::text as members,
       count(*) filter (where joined_at is not null)::text as joined
     from credentials`,
  );
  const memberCount = Number(rows[0]?.members ?? 0);
  const joinedCount = Number(rows[0]?.joined ?? 0);
  return {
    started: memberCount === SEAT_COUNT && joinedCount === SEAT_COUNT,
    joinedCount,
    memberCount: SEAT_COUNT,
  };
}
