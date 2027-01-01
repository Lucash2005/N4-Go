import { sql } from "@/lib/db";
import { getAuthorForViewer } from "@/lib/pairing";
import type { Username } from "@/lib/users";

const MAX_MESSAGE_LENGTH = 4000;

export async function getOwnMessage(username: Username): Promise<string> {
  const rows = await sql<{ body: string }>(
    "select body from messages where username = $1",
    [username],
  );
  return rows[0]?.body ?? "";
}

export async function getAssignedMessage(viewer: Username): Promise<{
  body: string;
  updatedAt: string | null;
}> {
  const author = await getAuthorForViewer(viewer);
  const rows = await sql<{ body: string; updated_at: string }>(
    "select body, updated_at::text as updated_at from messages where username = $1",
    [author],
  );
  return {
    body: rows[0]?.body ?? "",
    updatedAt: rows[0]?.updated_at ?? null,
  };
}

export async function saveMessage(username: Username, body: string): Promise<string> {
  const trimmed = body.replace(/\r\n/g, "\n");
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    throw new Response(JSON.stringify({ error: `訊息最多 ${MAX_MESSAGE_LENGTH} 字` }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
  await sql(
    `insert into messages (username, body, updated_at)
     values ($1, $2, now())
     on conflict (username) do update
     set body = excluded.body, updated_at = now()`,
    [username, trimmed],
  );
  return trimmed;
}
