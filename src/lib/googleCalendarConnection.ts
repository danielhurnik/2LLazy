import type { Account } from "next-auth";
import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { errorMessage } from "@/lib/guards";
import { probeCalendarAccess } from "@/lib/googleCalendar";
import { GOOGLE_CALENDAR_SCOPE, googleIdTokenEmail } from "@/lib/googleCalendarData";
import { MS_PER_MINUTE, MS_PER_SECOND } from "@/lib/time";

export const GOOGLE_PROVIDER = "google";
export const SETTINGS_PATH = "/settings";
export const GOOGLE_CALLBACK_PATH = "/api/auth/callback/google";
export const CALENDAR_ERROR_PARAM = "googleCalendarError";
export const CONNECT_STARTED_COOKIE = "google-calendar-connect-started";
export const CONNECT_ATTEMPT_TTL_MINUTES = 15;
export const CONNECT_ATTEMPT_TTL_SECONDS = (CONNECT_ATTEMPT_TTL_MINUTES * MS_PER_MINUTE) / MS_PER_SECOND;
export const GOOGLE_CALENDAR_CONSENT_PARAMS = {
  scope: `openid email profile ${GOOGLE_CALENDAR_SCOPE}`,
  access_type: "offline",
  prompt: "consent",
};

const REVOKE_ENDPOINT = "https://oauth2.googleapis.com/revoke";
const REVOKE_TIMEOUT_MS = 5 * MS_PER_SECOND;
const DEFAULT_ORIGIN = "http://localhost:3000";
const AUTH_ERROR_PARAM = "error";
const REQUIRED_PROFILE_PLACEHOLDERS = { name: "", email: "" };

export type GoogleCalendarProblem =
  | { kind: "callback-failed"; errorType: string }
  | { kind: "attempt-unfinished"; startedAt: string }
  | { kind: "sign-in-only" }
  | { kind: "api-disabled"; activationUrl: string | null }
  | { kind: "token-rejected"; detail: string }
  | { kind: "request-failed"; detail: string };

export interface GoogleCalendarStatus {
  connected: boolean;
  email: string | null;
  testUserEmail: string | null;
  syncEnabled: boolean;
  callbackUrl: string;
  problem: GoogleCalendarProblem | null;
}

export interface ConnectAttemptContext {
  callbackError: string | null;
  connectStartedAt: string | null;
  callbackUrl: string;
}

export const grantsCalendarScope = (scope: string | null | undefined): boolean =>
  (scope ?? "").split(/\s+/).includes(GOOGLE_CALENDAR_SCOPE);

export function callbackUrlFromHeaders(headers: Headers): string {
  const host = headers.get("x-forwarded-host") ?? headers.get("host");
  const protocol = headers.get("x-forwarded-proto") ?? "http";
  const origin = host ? `${protocol}://${host}` : DEFAULT_ORIGIN;
  return `${origin}${GOOGLE_CALLBACK_PATH}`;
}

function findGoogleAccount(userId: string) {
  return prisma.account.findFirst({
    where: { userId, provider: GOOGLE_PROVIDER },
    select: { providerAccountId: true, scope: true, refresh_token: true, access_token: true, id_token: true },
  });
}

function attemptIsRecent(startedAt: string | null): boolean {
  const started = Number(startedAt);
  return startedAt !== null && Number.isFinite(started) && Date.now() - started < CONNECT_ATTEMPT_TTL_MINUTES * MS_PER_MINUTE;
}

function disconnectedProblem(hasGoogleAccount: boolean, context: ConnectAttemptContext): GoogleCalendarProblem | null {
  if (context.callbackError) return { kind: "callback-failed", errorType: context.callbackError };
  if (attemptIsRecent(context.connectStartedAt)) {
    return { kind: "attempt-unfinished", startedAt: new Date(Number(context.connectStartedAt)).toISOString() };
  }
  return hasGoogleAccount ? { kind: "sign-in-only" } : null;
}

async function connectedProblem(userId: string): Promise<GoogleCalendarProblem | null> {
  const probe = await probeCalendarAccess(userId);
  if (probe.ok) return null;
  if (probe.reason === "api-disabled") return { kind: "api-disabled", activationUrl: probe.activationUrl };
  if (probe.reason === "unreachable" || probe.reason === "unknown") return { kind: "request-failed", detail: probe.detail };
  return { kind: "token-rejected", detail: probe.detail };
}

export async function getGoogleCalendarStatus(userId: string, context: ConnectAttemptContext): Promise<GoogleCalendarStatus> {
  const [account, profile] = await Promise.all([
    findGoogleAccount(userId),
    prisma.userProfile.findUnique({ where: { userId }, select: { googleCalendarSync: true, email: true } }),
  ]);
  const email = googleIdTokenEmail(account?.id_token);
  const connected = Boolean(account?.refresh_token && grantsCalendarScope(account?.scope));
  return {
    connected,
    email,
    testUserEmail: email ?? (profile?.email.trim() || null),
    syncEnabled: connected && (profile?.googleCalendarSync ?? false),
    callbackUrl: context.callbackUrl,
    problem: connected ? await connectedProblem(userId) : disconnectedProblem(account !== null, context),
  };
}

function freshTokenFields(account: Account) {
  return {
    access_token: account.access_token ?? null,
    expires_at: account.expires_at ?? null,
    scope: account.scope ?? null,
    id_token: account.id_token ?? null,
    token_type: account.token_type ?? null,
    ...(account.refresh_token ? { refresh_token: account.refresh_token } : {}),
  };
}

export async function rememberGoogleCalendarGrant(
  userId: string | undefined,
  account: Account | null | undefined,
): Promise<void> {
  if (!userId || account?.provider !== GOOGLE_PROVIDER || !grantsCalendarScope(account.scope)) return;
  await prisma.account.updateMany({
    where: { provider: GOOGLE_PROVIDER, providerAccountId: account.providerAccountId },
    data: freshTokenFields(account),
  });
  await prisma.userProfile.upsert({
    where: { userId },
    update: { googleCalendarSync: true },
    create: { userId, ...REQUIRED_PROFILE_PLACEHOLDERS, googleCalendarSync: true },
  });
}

async function revokeGoogleGrant(token: string | null): Promise<void> {
  if (!token) return;
  try {
    const res = await fetch(REVOKE_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ token }),
      signal: AbortSignal.timeout(REVOKE_TIMEOUT_MS),
    });
    if (!res.ok) console.warn(`[GCal] revoke answered HTTP ${res.status}`);
  } catch (err) {
    console.warn(`[GCal] revoke failed: ${errorMessage(err)}`);
  }
}

export async function forgetGoogleCalendarGrant(userId: string): Promise<void> {
  const account = await findGoogleAccount(userId);
  await revokeGoogleGrant(account?.refresh_token ?? account?.access_token ?? null);
  await prisma.account.deleteMany({ where: { userId, provider: GOOGLE_PROVIDER } });
  await prisma.userProfile.updateMany({ where: { userId }, data: { googleCalendarSync: false } });
}

function failedCallbackTarget(location: string, origin: string): string | null {
  const errorType = new URL(location, origin).searchParams.get(AUTH_ERROR_PARAM);
  if (!errorType) return null;
  return `${origin}${SETTINGS_PATH}?${new URLSearchParams({ [CALENDAR_ERROR_PARAM]: errorType })}`;
}

export function settleCalendarConnectCallback(request: NextRequest, response: Response): Response {
  const location = response.headers.get("location");
  const isConnectCallback =
    request.nextUrl.pathname === GOOGLE_CALLBACK_PATH && request.cookies.has(CONNECT_STARTED_COOKIE);
  if (!isConnectCallback || !location) return response;
  const settled = new NextResponse(response.body, { status: response.status, headers: response.headers });
  const failureTarget = failedCallbackTarget(location, request.nextUrl.origin);
  if (failureTarget) settled.headers.set("location", failureTarget);
  settled.cookies.delete({ name: CONNECT_STARTED_COOKIE, path: "/" });
  return settled;
}
