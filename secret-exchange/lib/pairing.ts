import { sql } from "@/lib/db";
import { participantNames } from "@/lib/members";
import type { Username } from "@/lib/users";

type PairRow = { viewer: string; author: string };

function shuffle<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/** Random derangement: each person reads exactly one other person, never themselves. */
export function createDerangement(users: readonly Username[]): PairRow[] {
  const list = [...users];
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const authors = shuffle(list);
    if (authors.every((author, i) => author !== list[i])) {
      return list.map((viewer, i) => ({ viewer, author: authors[i]! }));
    }
  }
  return list.map((viewer, i) => ({
    viewer,
    author: list[(i + 1) % list.length]!,
  }));
}

export async function ensurePairing(): Promise<PairRow[]> {
  const existing = await sql<PairRow>("select viewer, author from pairing order by viewer");
  const users = await participantNames();
  if (users.length < 2) {
    return existing;
  }
  if (existing.length === users.length) {
    return existing;
  }

  const pairs = createDerangement(users);
  await sql("delete from pairing");
  for (const pair of pairs) {
    await sql("insert into pairing (viewer, author) values ($1, $2)", [
      pair.viewer,
      pair.author,
    ]);
  }
  return pairs;
}

export async function resetPairing(): Promise<PairRow[]> {
  await sql("delete from pairing");
  return ensurePairing();
}

export async function getAuthorForViewer(viewer: Username): Promise<Username> {
  const pairs = await ensurePairing();
  const users = await participantNames();
  const found = pairs.find((p) => p.viewer === viewer);
  if (!found || !users.includes(found.author)) {
    throw new Error("pairing missing for viewer");
  }
  return found.author as Username;
}
