import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { sql } from "@/lib/db";
import { isMember } from "@/lib/members";
import type { Username } from "@/lib/users";

export const SESSION_COOKIE = "quiet_ring_session";
const SESSION_DAYS = 30;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export async function createSession(username: Username): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const tokenHash = hashToken(token);
  await sql("insert into sessions (token, username) values ($1, $2)", [
    tokenHash,
    username,
  ]);
  return token;
}

export async function destroySession(token: string | undefined): Promise<void> {
  if (!token) return;
  await sql("delete from sessions where token = $1", [hashToken(token)]);
}

export async function getSessionUsername(
  token: string | undefined,
): Promise<Username | null> {
  if (!token) return null;
  const tokenHash = hashToken(token);
  await sql("delete from sessions where created_at < now() - interval '30 days'");
  const rows = await sql<{ username: string }>(
    `select username from sessions
     where token = $1
       and created_at >= now() - interval '30 days'`,
    [tokenHash],
  );
  const username = rows[0]?.username;
  if (!username || !(await isMember(username))) return null;
  return username;
}

export async function readSessionCookie(): Promise<string | undefined> {
  const jar = await cookies();
  return jar.get(SESSION_COOKIE)?.value;
}

export async function requireUser(): Promise<Username> {
  const username = await getSessionUsername(await readSessionCookie());
  if (!username) {
    throw new Response(JSON.stringify({ error: "未登入" }), {
      status: 401,
      headers: { "content-type": "application/json" },
    });
  }
  return username;
}

export function sessionCookieOptions(token: string) {
  return {
    name: SESSION_COOKIE,
    value: token,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  };
}

export function clearSessionCookieOptions() {
  return {
    name: SESSION_COOKIE,
    value: "",
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  };
}

export function isAdmin(username: Username): boolean {
  const admin = (process.env.QUIET_RING_ADMIN ?? "").trim().toLowerCase();
  return admin !== "" && username === admin;
}
