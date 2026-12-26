import { Skeleton } from "@mui/material";
import { PageHeader } from "@/components/ui/PageHeader";
import { SettingsSection } from "@/components/ui/SettingsSection";

const SECTION_TITLES = ["Profile", "CV and documents", "Search profile", "Google Calendar"];

export default function SettingsLoading() {
  return (
    <div aria-busy>
      <PageHeader title="Settings" />
      {SECTION_TITLES.map((title) => (
        <SettingsSection key={title} title={title} description={<Skeleton variant="text" width="80%" />}>
          <Skeleton variant="rounded" height={160} />
        </SettingsSection>
      ))}
    </div>
  );
}
