import { Box, Skeleton } from "@mui/material";
import { PageHeader } from "@/components/ui/PageHeader";
import { ui } from "@/theme/tokens";

const DAYS_PER_WEEK = 7;
const PLACEHOLDER_WEEKS = 5;

export default function InterviewsLoading() {
  return (
    <Box aria-busy>
      <PageHeader title="Interviews" meta={<Skeleton variant="text" width={240} />} />
      <Skeleton variant="text" height={40} />
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: `repeat(${DAYS_PER_WEEK}, minmax(0, 1fr))`,
          borderTop: `1px solid ${ui.line}`,
        }}
      >
        {Array.from({ length: DAYS_PER_WEEK * PLACEHOLDER_WEEKS }, (_, index) => (
          <Box key={index} sx={{ height: { xs: 44, md: 96 }, p: 1, borderBottom: `1px solid ${ui.line}` }}>
            <Skeleton variant="text" width={20} />
          </Box>
        ))}
      </Box>
    </Box>
  );
}
