import { NextRequest } from "next/server";
import { adminPasswordConfigured, verifyAdminPassword } from "@/lib/auth";
import { resetPairing } from "@/lib/pairing";
import { assertSameOriginMutation, json, readJson, withApi } from "@/lib/request";

export async function POST(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    if (adminPasswordConfigured() === "") {
      return json({ error: "尚未設定管理員密碼" }, { status: 503 });
    }
    const body = await readJson<{ password?: string }>(request);
    if (!verifyAdminPassword(body.password ?? "")) {
      return json({ error: "管理員密碼不正確" }, { status: 401 });
    }
    await resetPairing();
    return json({ ok: true, message: "配對已重新抽籤" });
  });
}
