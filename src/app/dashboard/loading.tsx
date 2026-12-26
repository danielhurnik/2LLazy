import { Box, Skeleton } from "@mui/material";
import { PageHeader } from "@/components/ui/PageHeader";
import { indexLayoutSx, listRowSx } from "@/theme/tokens";

const SKELETON_ROW_COUNT = 4;

export default function DashboardLoading() {
  return (
    <Box aria-busy>
      <PageHeader title="Applications" meta={<Skeleton variant="text" width={240} />} />
      <Box sx={indexLayoutSx}>
        <Skeleton variant="rounded" height={378} sx={{ display: { xs: "none", md: "block" } }} />
        <Box sx={{ minWidth: 0 }}>
          <Skeleton variant="rounded" height={40} sx={{ mb: 2.5 }} />
          {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
            <Box key={index} sx={listRowSx}>
              <Skeleton variant="text" width="46%" height={26} />
              <Skeleton variant="text" width="34%" height={22} />
              <Skeleton variant="rectangular" height={52} sx={{ mt: 1.75 }} />
            </Box>
          ))}
        </Box>
      </Box>
    </Box>
  );
}
