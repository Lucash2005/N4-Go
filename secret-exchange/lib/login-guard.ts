import { sql } from "@/lib/db";

const MAX_PASSWORD_CHARS = 72;
const MAX_CONCURRENT_CHECKS = 2;
const MAX_ATTEMPTS_PER_MINUTE = 40;

let activeChecks = 0;

export async function assertLoginRate(): Promise<void> {
  await sql(
    `insert into login_throttle (bucket, attempts, window_start)
     values ('login', 0, now())
     on conflict (bucket) do nothing`,
  );
  await sql(
    `update login_throttle
     set attempts = case
           when window_start < now() - interval '1 minute' then 0
           else attempts
         end,
         window_start = case
           when window_start < now() - interval '1 minute' then now()
           else window_start
         end
     where bucket = 'login'`,
  );
  const rows = await sql<{ attempts: number }>(
    `update login_throttle
     set attempts = attempts + 1
     where bucket = 'login'
     returning attempts`,
  );
  if ((rows[0]?.attempts ?? 0) > MAX_ATTEMPTS_PER_MINUTE) {
    throw new Response(JSON.stringify({ error: "請稍後再試" }), {
      status: 429,
      headers: { "content-type": "application/json" },
    });
  }
}

export function passwordWithinLimit(password: string): boolean {
  return password.length > 0 && password.length <= MAX_PASSWORD_CHARS;
}

export async function withPasswordCheck<T>(work: () => Promise<T>): Promise<T> {
  if (activeChecks >= MAX_CONCURRENT_CHECKS) {
    throw new Response(JSON.stringify({ error: "請稍後再試" }), {
      status: 429,
      headers: { "content-type": "application/json" },
    });
  }

  activeChecks += 1;
  try {
    return await work();
  } finally {
    activeChecks -= 1;
  }
}
