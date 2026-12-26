import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getSettingsData } from "@/lib/data/settings";
import {
  CALENDAR_ERROR_PARAM,
  CONNECT_STARTED_COOKIE,
  callbackUrlFromHeaders,
  getGoogleCalendarStatus,
  type ConnectAttemptContext,
} from "@/lib/googleCalendarConnection";
import { SettingsClient } from "./_components/SettingsClient";

export const revalidate = 300;

type SettingsSearchParams = Promise<{ [CALENDAR_ERROR_PARAM]?: string }>;

async function connectAttemptContext(searchParams: SettingsSearchParams): Promise<ConnectAttemptContext> {
  const [params, cookieJar, requestHeaders] = await Promise.all([searchParams, cookies(), headers()]);
  return {
    callbackError: params[CALENDAR_ERROR_PARAM] ?? null,
    connectStartedAt: cookieJar.get(CONNECT_STARTED_COOKIE)?.value ?? null,
    callbackUrl: callbackUrlFromHeaders(requestHeaders),
  };
}

export default async function SettingsPage({ searchParams }: { searchParams: SettingsSearchParams }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const [data, googleCalendar] = await Promise.all([
    getSettingsData(session.user.id),
    getGoogleCalendarStatus(session.user.id, await connectAttemptContext(searchParams)),
  ]);
  return <SettingsClient {...data} googleCalendar={googleCalendar} />;
}
