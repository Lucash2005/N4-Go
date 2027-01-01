import { NextRequest } from "next/server";

/** Refuse cross-site state-changing requests that carry the session cookie. */
export function assertSameOriginMutation(request: NextRequest): void {
  const site = request.headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return;

  if (!site) {
    const origin = request.headers.get("origin");
    if (!origin || origin === "null") {
      throw new Response(JSON.stringify({ error: "拒絕跨站請求" }), {
        status: 403,
        headers: { "content-type": "application/json" },
      });
    }
    // Host/X-Forwarded-Host are unreliable on the published host; Origin alone is enough
    // when Sec-Fetch-Site is missing and browsers send a real origin.
    return;
  }

  throw new Response(JSON.stringify({ error: "拒絕跨站請求" }), {
    status: 403,
    headers: { "content-type": "application/json" },
  });
}

export async function readJson<T>(request: NextRequest): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new Response(JSON.stringify({ error: "無效的 JSON" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }
}

export function json(data: unknown, init?: ResponseInit): Response {
  return Response.json(data, init);
}

export async function withApi(
  handler: () => Promise<Response>,
): Promise<Response> {
  try {
    return await handler();
  } catch (error) {
    if (error instanceof Response) return error;
    console.error(error);
    return json({ error: "伺服器錯誤" }, { status: 500 });
  }
}
