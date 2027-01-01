import { sql } from "@/lib/db";
import { normalizeUsername } from "@/lib/users";

const MAX_FAILURES = 5;

export async function assertLoginAllowed(usernameRaw: string): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;

  await sql("delete from login_attempts where locked_until is not null and locked_until < now()");
  const rows = await sql<{ failures: number; locked_until: string | null }>(
    "select failures, locked_until::text as locked_until from login_attempts where username = $1",
    [username],
  );
  const row = rows[0];
  if (row?.locked_until) {
    throw new Response(JSON.stringify({ error: "嘗試太多次，請稍後再試" }), {
      status: 429,
      headers: { "content-type": "application/json" },
    });
  }
}

export async function recordLoginFailure(usernameRaw: string): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;

  await sql(
    `insert into login_attempts (username, failures, locked_until)
     values ($1, 1, null)
     on conflict (username) do update
     set failures = login_attempts.failures + 1,
         locked_until = case
           when login_attempts.failures + 1 >= $2
             then now() + interval '15 minutes'
           else login_attempts.locked_until
         end`,
    [username, MAX_FAILURES],
  );
}

export async function clearLoginFailures(usernameRaw: string): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;
  await sql("delete from login_attempts where username = $1", [username]);
}
