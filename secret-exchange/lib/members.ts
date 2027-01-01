import { sql } from "@/lib/db";
import { memberNames } from "@/lib/users";

export async function ensureMembers(): Promise<void> {
  for (const username of memberNames()) {
    await sql(
      `insert into credentials (username, password_hash)
       values ($1, null)
       on conflict (username) do nothing`,
      [username],
    );
    await sql(
      `insert into messages (username, body)
       values ($1, '')
       on conflict (username) do nothing`,
      [username],
    );
  }
}
