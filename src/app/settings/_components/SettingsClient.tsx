import { Box } from "@mui/material";
import { PageHeader } from "@/components/ui/PageHeader";
import { UserProfileCard } from "./UserProfileCard";
import { CvDocumentsCard } from "./CvDocumentsCard";
import { GoogleCalendarCard } from "./GoogleCalendarCard";
import { SearchProfileCard } from "@/components/jobs/SearchProfileCard";
import type { UploadedFile, UserProfile } from "@/types";
import type { GoogleCalendarStatus } from "@/lib/googleCalendarConnection";

interface Props {
  profile: UserProfile;
  uploadedFiles: UploadedFile[];
  googleCalendar: GoogleCalendarStatus;
}

export function SettingsClient({ profile, uploadedFiles, googleCalendar }: Props) {
  return (
    <Box>
      <PageHeader title="Settings" />
      <UserProfileCard profile={profile} />
      <CvDocumentsCard uploadedFiles={uploadedFiles} />
      <SearchProfileCard />
      <GoogleCalendarCard googleCalendar={googleCalendar} />
    </Box>
  );
}
