import { createHash, timingSafeEqual } from "node:crypto";

const published = (process.env.CURSOR_APP_ID?.trim() ?? "") !== "";

function configured(name: "QUIET_RING_JOIN_CODE" | "QUIET_RING_HOST_PASSWORD"): string {
  const value = process.env[name]?.trim() ?? "";
  if (value) return value;
  if (published) return "";
  return name === "QUIET_RING_JOIN_CODE" ? "local-join" : "local-host";
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value.trim().toLowerCase()).digest();
}

export function secretConfigured(name: "QUIET_RING_JOIN_CODE" | "QUIET_RING_HOST_PASSWORD"): boolean {
  return configured(name) !== "";
}

export function matchesSecret(
  input: string,
  name: "QUIET_RING_JOIN_CODE" | "QUIET_RING_HOST_PASSWORD",
): boolean {
  const expected = configured(name);
  if (!expected || input.trim().length === 0 || input.trim().length > 72) return false;
  return timingSafeEqual(digest(input), digest(expected));
}
