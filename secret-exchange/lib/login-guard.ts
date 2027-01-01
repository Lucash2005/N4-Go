import { sql } from "@/lib/db";
import { normalizeUsername } from "@/lib/users";

type Query = <T = Record<string, unknown>>(
  text: string,
  params?: unknown[],
) => Promise<T[]>;

const MAX_PASSWORD_CHARS = 72;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;
const NAME_WINDOW_LIMIT = 20;

export function passwordWithinLimit(password: string): boolean {
  return password.length > 0 && password.length <= MAX_PASSWORD_CHARS;
}

export async function takeNameLoginAttempt(usernameRaw: string): Promise<boolean> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return true;
  const rows = await sql<{ attempts: number }>(
    `insert into login_throttle (bucket, attempts, window_start)
     values ($1, 1, now())
     on conflict (bucket) do update
     set attempts = case
           when login_throttle.window_start <= now() - interval '1 minute' then 1
           else login_throttle.attempts + 1
         end,
         window_start = case
           when login_throttle.window_start <= now() - interval '1 minute' then now()
           else login_throttle.window_start
         end
     returning attempts`,
    [`name:${username}`],
  );
  return (rows[0]?.attempts ?? NAME_WINDOW_LIMIT + 1) <= NAME_WINDOW_LIMIT;
}

export async function isLoginLocked(
  usernameRaw: string,
  query: Query = sql,
): Promise<boolean> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return false;
  const rows = await query<{ locked: boolean }>(
    `select locked_until is not null and locked_until > now() as locked
     from login_attempts
     where username = $1`,
    [username],
  );
  return Boolean(rows[0]?.locked);
}

export async function recordLoginFailure(
  usernameRaw: string,
  query: Query = sql,
): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;
  await query(
    `delete from login_attempts
     where locked_until is not null
       and locked_until <= now()`,
  );
  const member = await query<{ username: string }>(
    "select username from credentials where username = $1",
    [username],
  );
  if (!member[0]) return;
  await query(
    `insert into login_attempts (username, failures, locked_until)
     values ($1, 1, null)
     on conflict (username) do update
     set failures = case
           when login_attempts.locked_until is not null
            and login_attempts.locked_until > now()
             then login_attempts.failures
           when login_attempts.locked_until is not null
            and login_attempts.locked_until <= now()
             then 1
           else login_attempts.failures + 1
         end,
         locked_until = case
           when login_attempts.locked_until is not null
            and login_attempts.locked_until > now()
             then login_attempts.locked_until
           when (
             case
               when login_attempts.locked_until is not null
                and login_attempts.locked_until <= now()
                 then 1
               else login_attempts.failures + 1
             end
           ) >= $2
             then now() + ($3 || ' minutes')::interval
           else null
         end`,
    [username, MAX_FAILURES, String(LOCK_MINUTES)],
  );
}

export async function clearLoginFailures(
  usernameRaw: string,
  query: Query = sql,
): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;
  await query("delete from login_attempts where username = $1", [username]);
}

