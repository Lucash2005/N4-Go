export type Username = string;

export function memberNames(): Username[] {
  const names = (process.env.QUIET_RING_MEMBERS ?? "")
    .split(",")
    .map((name) => name.trim().toLowerCase())
    .filter(Boolean);
  return [...new Set(names)];
}

export function isUsername(value: string): value is Username {
  return memberNames().includes(value);
}

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function displayName(username: Username): string {
  return username.charAt(0).toUpperCase() + username.slice(1);
}
