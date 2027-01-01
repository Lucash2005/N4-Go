import { sql } from "@/lib/db";
import { normalizeUsername } from "@/lib/users";

const MAX_PASSWORD_CHARS = 72;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

export function passwordWithinLimit(password: string): boolean {
  return password.length > 0 && password.length <= MAX_PASSWORD_CHARS;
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
    `delete from login_attempts
     where locked_until is not null
       and locked_until <= now()`,
  );
  const member = await sql<{ username: string }>(
    "select username from credentials where username = $1",
    [username],
  );
  if (!member[0]) return;
  await sql(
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

export async function clearLoginFailures(usernameRaw: string): Promise<void> {
  const username = normalizeUsername(usernameRaw);
  if (!username) return;
  await sql("delete from login_attempts where username = $1", [username]);
}

