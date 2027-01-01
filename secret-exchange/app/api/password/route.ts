import { NextRequest } from "next/server";
import { requireUser } from "@/lib/auth";
import { ensureInitialPasswords } from "@/lib/initial-passwords";
import { passwordWithinLimit } from "@/lib/login-guard";
import {
  hasCustomPassword,
  setPassword,
  validateNewPassword,
  verifyLogin,
} from "@/lib/passwords";
import { assertSameOriginMutation, json, readJson, withApi } from "@/lib/request";

export async function PUT(request: NextRequest) {
  return withApi(async () => {
    assertSameOriginMutation(request);
    const username = await requireUser();
    await ensureInitialPasswords();
    const body = await readJson<{
      currentPassword?: string;
      newPassword?: string;
    }>(request);

    const currentPassword = body.currentPassword ?? "";
    const newPassword = body.newPassword ?? "";
    if (!passwordWithinLimit(currentPassword)) {
      return json({ error: "目前密碼不正確" }, { status: 401 });
    }
    const verified = await verifyLogin(username, currentPassword);
    if (!verified) {
      return json({ error: "目前密碼不正確" }, { status: 401 });
    }

    const invalid = validateNewPassword(newPassword);
    if (invalid) {
      return json({ error: invalid }, { status: 400 });
    }

    await setPassword(username, newPassword);
    return json({
      ok: true,
      hasCustomPassword: await hasCustomPassword(username),
    });
  });
}
