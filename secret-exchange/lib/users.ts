export const USERS = ["paul", "wenchi", "joanne", "lucas"] as const;

export type Username = (typeof USERS)[number];

export function isUsername(value: string): value is Username {
  return (USERS as readonly string[]).includes(value);
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

/** Login passwords are the usernames themselves, by design for this private circle. */
export function verifyPassword(username: string, password: string): boolean {
  const user = normalizeUsername(username);
  const pass = normalizeUsername(password);
  return isUsername(user) && pass === user;
}

export function displayName(username: Username): string {
  return username.charAt(0).toUpperCase() + username.slice(1);
}
