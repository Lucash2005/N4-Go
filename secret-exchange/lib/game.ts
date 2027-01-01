import { sql, withTransaction } from "@/lib/db";
import type { Username } from "@/lib/users";

export async function markJoined(username: string): Promise<void> {
  await sql(
    `update credentials
     set joined_at = coalesce(joined_at, now())
     where username = $1`,
    [username],
  );
}

export async function rememberHost(username: Username): Promise<void> {
  await sql(
    `update game_state
     set host = coalesce(host, $1)
     where id = 1`,
    [username],
  );
}

export async function gameStatus(): Promise<{
  started: boolean;
  joinedCount: number;
  host: string | null;
  resetUsed: boolean;
}> {
  const [state, counted] = await Promise.all([
    sql<{ host: string | null; started_at: string | null; reset_at: string | null }>(
      "select host, started_at::text as started_at, reset_at::text as reset_at from game_state where id = 1",
    ),
    sql<{ count: string }>("select count(*)::text as count from credentials"),
  ]);
  return {
    started: Boolean(state[0]?.started_at),
    joinedCount: Number(counted[0]?.count ?? 0),
    host: state[0]?.host ?? null,
    resetUsed: Boolean(state[0]?.reset_at),
  };
}

export async function isHost(username: Username): Promise<boolean> {
  const state = await gameStatus();
  return state.host === username;
}

export async function startGame(): Promise<void> {
  await sql(
    `update game_state
     set started_at = coalesce(started_at, now())
     where id = 1`,
  );
}

export async function clearAllGameData(): Promise<void> {
  await withTransaction(async (query) => {
    await query("delete from sessions");
    await query("delete from pairing");
    await query("delete from messages");
    await query("delete from login_attempts");
    await query("delete from credentials");
    await query("delete from login_throttle");
    await query(
      `update game_state
       set host = null,
           started_at = null,
           reset_at = null
       where id = 1`,
    );
  });
}
