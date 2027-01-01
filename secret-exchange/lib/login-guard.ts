import { sql } from "@/lib/db";
import { normalizeUsername } from "@/lib/users";

const MAX_PASSWORD_CHARS = 72;
const MAX_CONCURRENT_CHECKS = 2;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
const MAX_NEW_NAMES_PER_WINDOW = 40;

let activeChecks = 0;

export function passwordWithinLimit(password: string): boolean {
  return password.length > 0 && password.length <= MAX_PASSWORD_CHARS;
}

export async function withPasswordCheck<T>(work: () => Promise<T>): Promise<T> {
  if (activeChecks >= MAX_CONCURRENT_CHECKS) {
    throw new Response(JSON.stringify({ error: "請稍後再試" }), {
      status: 429,
      headers: { "content-type": "application/json" },
    });
  }

  activeChecks += 1;
  try {
    return await work();
  } finally {
    activeChecks -= 1;
  }
}

export async function isLoginLocked(usernameRaw: string): Promise<boolean> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return false;
  const rows = await sql<{ locked: boolean }>(
    `select locked_until is not null and locked_until > now() as locked
     from login_attempts
     where username = $1`,
    [username],
  );
  return Boolean(rows[0]?.locked);
}

export async function recordLoginFailure(usernameRaw: string): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;
  await sql(
    `insert into login_attempts (username, failures, locked_until)
     values ($1, 1, null)
     on conflict (username) do update
     set failures = case
           when login_attempts.locked_until is not null
            and login_attempts.locked_until > now()
             then login_attempts.failures
           else login_attempts.failures + 1
         end,
         locked_until = case
           when login_attempts.locked_until is not null
            and login_attempts.locked_until > now()
             then login_attempts.locked_until
           when login_attempts.failures + 1 >= $2
             then now() + ($3 || ' minutes')::interval
           else null
         end`,
    [username, MAX_FAILURES, String(LOCK_MINUTES)],
  );
}

export async function clearLoginFailures(usernameRaw: string): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;
  await sql("delete from login_attempts where username = $1", [username]);
}

export async function allowNewName(): Promise<boolean> {
  await sql(
    `insert into login_throttle (bucket, attempts, window_start)
     values ('new-names', 0, now())
     on conflict (bucket) do nothing`,
  );
  await sql(
    `update login_throttle
     set attempts = case
           when window_start < now() - interval '10 minutes' then 0
           else attempts
         end,
         window_start = case
           when window_start < now() - interval '10 minutes' then now()
           else window_start
         end
     where bucket = 'new-names'`,
  );
  const rows = await sql<{ attempts: number }>(
    `update login_throttle
     set attempts = attempts + 1
     where bucket = 'new-names'
     returning attempts`,
  );
  return (rows[0]?.attempts ?? 0) <= MAX_NEW_NAMES_PER_WINDOW;
}
