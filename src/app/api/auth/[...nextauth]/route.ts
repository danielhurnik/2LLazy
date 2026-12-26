import type { NextRequest } from "next/server";
import { handlers } from "@/auth";
import { settleCalendarConnectCallback } from "@/lib/googleCalendarConnection";

export async function GET(request: NextRequest) {
  return settleCalendarConnectCallback(request, await handlers.GET(request));
}

export const { POST } = handlers;
