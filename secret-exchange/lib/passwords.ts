import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { sql } from "@/lib/db";
import { passwordWithinLimit, withPasswordCheck } from "@/lib/login-guard";
import { isUsername, normalizeUsername, type Username } from "@/lib/users";

const KEY_LEN = 64;
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const MIN_PASSWORD_LENGTH = 1;
const MAX_PASSWORD_LENGTH = 72;

function derive(password: string, salt: string, n: number, r: number, p: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, KEY_LEN, { N: n, r, p, maxmem: 64 * 1024 * 1024 }, (error, derived) => {
      if (error) reject(error);
      else resolve(derived);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = await derive(password, salt, SCRYPT_N, SCRYPT_R, SCRYPT_P);
  return `scrypt$${SCRYPT_N}$${SCRYPT_R}$${SCRYPT_P}$${salt}$${derived.toString("hex")}`;
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const parts = stored.split("$");
  let salt = "";
  let hash = "";
  let n = SCRYPT_N;
  let r = SCRYPT_R;
  let p = SCRYPT_P;

  if (parts.length === 3 && parts[0] === "scrypt") {
    salt = parts[1] ?? "";
    hash = parts[2] ?? "";
  } else if (parts.length === 6 && parts[0] === "scrypt") {
    n = Number(parts[1]);
    r = Number(parts[2]);
    p = Number(parts[3]);
    salt = parts[4] ?? "";
    hash = parts[5] ?? "";
  } else {
    return false;
  }

  if (!salt || !hash || !Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) {
    return false;
  }

  const derived = await derive(password, salt, n, r, p);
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

export async function verifyLogin(usernameRaw: string, password: string): Promise<Username | null> {
  const username = normalizeUsername(usernameRaw);
  if (!isUsername(username) || !passwordWithinLimit(password)) return null;

  const stored = await getPasswordHash(username);
  if (!stored) {
    return withPasswordCheck(async () =>
      password.trim().toLowerCase() === username ? username : null,
    );
  }
  return withPasswordCheck(async () => ((await passwordMatches(password, stored)) ? username : null));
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
