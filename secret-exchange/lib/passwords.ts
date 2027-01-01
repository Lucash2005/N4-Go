import { isUsername, normalizeUsername, type Username } from "@/lib/users";

/** A participant logs in with their own name. The page itself is the shared secret. */
export function verifyLogin(usernameRaw: string): Username | null {
  const username = normalizeUsername(usernameRaw);
  if (!isUsername(username)) return null;
  return username;
}
