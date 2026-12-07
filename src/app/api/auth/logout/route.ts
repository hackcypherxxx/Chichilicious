import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { getAuth } from "@/lib/auth";
import { clearLocalPreviewCookie, isLocalPreviewAuthAllowed } from "@/lib/auth/session";
import { isDatabaseConfigured } from "@/lib/db";
import { isSameOriginRequest } from "@/lib/security/http";

export async function POST(request: Request) {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  if (isLocalPreviewAuthAllowed()) {
    await clearLocalPreviewCookie();
    return NextResponse.json({ ok: true });
  }

  if (isDatabaseConfigured()) {
    const auth = getAuth();
    const reqHeaders = await headers();
    const res = await auth.api.signOut({ headers: reqHeaders, asResponse: true });
    const nextRes = NextResponse.json({ ok: true });
    const cookiesList =
      typeof res.headers.getSetCookie === "function" ? res.headers.getSetCookie() : [];
    if (cookiesList.length > 0) {
      for (const c of cookiesList) {
        nextRes.headers.append("set-cookie", c);
      }
    } else {
      const setCookie = res.headers.get("set-cookie");
      if (setCookie) nextRes.headers.set("set-cookie", setCookie);
    }
    return nextRes;
  }

  return NextResponse.json({ ok: true });
}
