import { Box, Skeleton } from "@mui/material";
import { PageHeader } from "@/components/ui/PageHeader";

const FIGURE_PLACEHOLDERS = 3;
const CHART_PLACEHOLDERS = 2;

export default function StatsLoading() {
  return (
    <Box aria-busy>
      <PageHeader title="Stats" meta={<Skeleton variant="text" width={240} />} />
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, columnGap: 10, rowGap: 2, py: 1 }}>
        {Array.from({ length: FIGURE_PLACEHOLDERS }, (_, index) => (
          <Skeleton key={index} variant="rounded" sx={{ height: { xs: 44, md: 112 } }} />
        ))}
      </Box>
      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" }, columnGap: 10, rowGap: 3, mt: 6 }}>
        {Array.from({ length: CHART_PLACEHOLDERS }, (_, index) => (
          <Skeleton key={index} variant="rounded" height={220} />
        ))}
      </Box>
    </Box>
  );
}
