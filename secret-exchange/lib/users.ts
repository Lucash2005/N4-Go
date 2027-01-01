export type Username = string;

const MAX_NAME_CHARS = 32;

export function normalizeUsername(value: string): string {
  return value.trim().toLowerCase();
}

export function cleanDisplayName(value: string): string {
  return value.trim().replace(/\s+/g, " ");
}

export function isAllowedName(value: string): boolean {
  const display = cleanDisplayName(value);
  return display.length > 0 && display.length <= MAX_NAME_CHARS;
}

export function displayName(username: Username): string {
  return username;
}
