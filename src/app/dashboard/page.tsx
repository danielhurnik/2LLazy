import { getApplications } from "@/lib/data/applications";
import { DashboardClient } from "./_components/DashboardClient";
import { requireUserId } from "@/lib/auth/sessionManager";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const userId = await requireUserId();
  return <DashboardClient applications={await getApplications(userId)} />;
}
