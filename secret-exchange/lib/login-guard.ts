const MAX_PASSWORD_CHARS = 72;
const MAX_CONCURRENT_CHECKS = 2;

let activeChecks = 0;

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
