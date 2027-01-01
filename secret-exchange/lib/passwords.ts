import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { passwordWithinLimit } from "@/lib/login-guard";

const scrypt = promisify(scryptCb);
const KEY_LEN = 64;

function normalizePassword(password: string): string {
  return password.trim().toLowerCase();
}

export function isUsablePassword(password: string): boolean {
  return passwordWithinLimit(password.trim());
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(normalizePassword(password), salt, KEY_LEN)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function passwordMatches(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  const derived = (await scrypt(normalizePassword(password), salt, KEY_LEN)) as Buffer;
  const expected = Buffer.from(hash, "hex");
  if (expected.length !== derived.length) return false;
  return timingSafeEqual(expected, derived);
}
