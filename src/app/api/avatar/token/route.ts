import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const LIVEAVATAR_TOKEN_URL = "https://api.liveavatar.com/v1/sessions/token";

function getLiveAvatarEnv() {
  const apiKey = (
    process.env.LIVEAVATAR_API_KEY ||
    process.env.HEYGEN_API_KEY ||
    ""
  ).trim();
  const avatarId = (
    process.env.LIVEAVATAR_AVATAR_ID ||
    process.env.HEYGEN_AVATAR_ID ||
    ""
  ).trim();
  const voiceId = (
    process.env.LIVEAVATAR_VOICE_ID ||
    process.env.HEYGEN_VOICE_ID ||
    ""
  ).trim();
  const contextId = (
    process.env.LIVEAVATAR_CONTEXT_ID ||
    process.env.HEYGEN_CONTEXT_ID ||
    ""
  ).trim();
  const sandbox =
    (process.env.LIVEAVATAR_SANDBOX || "").trim().toLowerCase() === "true";

  return { apiKey, avatarId, voiceId, contextId, sandbox };
}

export async function GET() {
  const { apiKey, avatarId } = getLiveAvatarEnv();
  return NextResponse.json(
    { enabled: Boolean(apiKey && avatarId) },
    {
      status: 200,
      headers: { "Cache-Control": "no-store" },
    }
  );
}

export async function POST() {
  const { apiKey, avatarId, voiceId, contextId, sandbox } = getLiveAvatarEnv();

  if (!apiKey || !avatarId) {
    return NextResponse.json(
      {
        error:
          "LiveAvatar is not configured yet. Add LIVEAVATAR_API_KEY and LIVEAVATAR_AVATAR_ID to your environment variables.",
      },
      { status: 503 }
    );
  }

  const avatarPersona: Record<string, string> = { language: "en" };
  if (voiceId) avatarPersona.voice_id = voiceId;
  if (contextId) avatarPersona.context_id = contextId;

  try {
    const upstream = await fetch(LIVEAVATAR_TOKEN_URL, {
      method: "POST",
      headers: {
        "X-API-KEY": apiKey,
        accept: "application/json",
        "content-type": "application/json",
      },
      body: JSON.stringify({
        mode: "FULL",
        avatar_id: avatarId,
        is_sandbox: sandbox,
        avatar_persona: avatarPersona,
      }),
      cache: "no-store",
    });

    const payload = (await upstream.json().catch(() => null)) as {
      code?: number;
      message?: string;
      data?: { session_id?: string; session_token?: string };
    } | null;

    const sessionToken = payload?.data?.session_token;
    const sessionId = payload?.data?.session_id;

    if (!upstream.ok || !sessionToken) {
      // Log only status/code — never log API keys or tokens
      console.error("[avatar/token] Upstream token request failed", {
        status: upstream.status,
        code: payload?.code,
      });
      return NextResponse.json(
        { error: payload?.message || "Failed to initialize live avatar session." },
        { status: 502 }
      );
    }

    return NextResponse.json(
      {
        sessionId: sessionId || null,
        sessionToken,
      },
      {
        status: 200,
        headers: { "Cache-Control": "no-store" },
      }
    );
  } catch {
    console.error("[avatar/token] Network error contacting LiveAvatar API");
    return NextResponse.json(
      { error: "Unable to reach live avatar service right now." },
      { status: 502 }
    );
  }
}
