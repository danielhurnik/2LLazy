import { Box, Skeleton } from "@mui/material";
import { PageHeader } from "@/components/ui/PageHeader";
import { listRowSx } from "@/theme/tokens";

const SKELETON_ROW_COUNT = 4;

export default function FavouritesLoading() {
  return (
    <Box aria-busy>
      <PageHeader title="Saved jobs" meta={<Skeleton variant="text" width={240} />} />
      <Skeleton variant="rounded" height={40} sx={{ mb: 2.5 }} />
      {Array.from({ length: SKELETON_ROW_COUNT }, (_, index) => (
        <Box key={index} sx={listRowSx}>
          <Skeleton variant="text" width="38%" height={26} />
          <Skeleton variant="text" width="28%" height={22} />
          <Skeleton variant="text" width="56%" height={22} sx={{ mt: 1 }} />
          <Skeleton variant="text" width="50%" height={22} />
        </Box>
      ))}
    </Box>
  );
}
