import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { sql } from "@/lib/db";
import { isUsername, normalizeUsername, type Username } from "@/lib/users";

const scrypt = promisify(scryptCb);
const KEY_LEN = 64;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_LENGTH = 72;

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, KEY_LEN)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const derived = (await scrypt(password, salt, KEY_LEN)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(expected, derived);
}

export async function getPasswordHash(username: Username): Promise<string | null> {
  const rows = await sql<{ password_hash: string | null }>(
    "select password_hash from credentials where username = $1",
    [username],
  );
  return rows[0]?.password_hash ?? null;
}

export async function hasCustomPassword(username: Username): Promise<boolean> {
  return (await getPasswordHash(username)) !== null;
}

function reversedName(username: Username): string {
  return username.split("").reverse().join("");
}

/** First login uses the person's name reversed, ignoring case. After they set a password, only that password works. */
export async function verifyLogin(usernameRaw: string, password: string): Promise<Username | null> {
  const username = normalizeUsername(usernameRaw);
  if (!isUsername(username)) return null;

  const stored = await getPasswordHash(username);
  if (!stored) {
    return normalizeUsername(password) === reversedName(username) ? username : null;
  }
  return (await passwordMatches(password, stored)) ? username : null;
}

export function validateNewPassword(password: string): string | null {
  if (password.length < MIN_PASSWORD_LENGTH) {
    return `新密碼至少 ${MIN_PASSWORD_LENGTH} 個字`;
  }
  if (password.length > MAX_PASSWORD_LENGTH) {
    return `新密碼最多 ${MAX_PASSWORD_LENGTH} 個字`;
  }
  return null;
}

export async function setPassword(username: Username, password: string): Promise<void> {
  const passwordHash = await hashPassword(password);
  await sql(
    `insert into credentials (username, password_hash, updated_at)
     values ($1, $2, now())
     on conflict (username) do update
     set password_hash = excluded.password_hash, updated_at = now()`,
    [username, passwordHash],
  );
}
