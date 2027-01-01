import { timingSafeEqual } from "node:crypto";
import { passwordWithinLimit, withPasswordCheck } from "@/lib/login-guard";
import { isUsername, memberNames, normalizeUsername, type Username } from "@/lib/users";

/** Shared login password from ADMIN_PASSWORD. Empty means login stays closed. */
export function sharedLoginPassword(): string {
  return process.env.ADMIN_PASSWORD?.trim() ?? "";
}

function passwordsMatch(given: string, expected: string): boolean {
  const left = Buffer.from(given);
  const right = Buffer.from(expected);
  if (left.length !== right.length) return false;
  return timingSafeEqual(left, right);
}

export async function verifyLogin(usernameRaw: string, password: string): Promise<Username | null> {
  const username = normalizeUsername(usernameRaw);
  if (!isUsername(username) || !passwordWithinLimit(password)) return null;

  const expected = sharedLoginPassword();
  if (expected === "") return null;
  const expectedNorm = expected.toLowerCase();
  if (memberNames().includes(expectedNorm)) return null;

  const given = password.trim().toLowerCase();
  return withPasswordCheck(async () => (passwordsMatch(given, expectedNorm) ? username : null));
}
