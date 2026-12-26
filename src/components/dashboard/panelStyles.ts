import { linkSx, ui } from "@/theme/tokens";

const CALLOUT_COLORS = {
  notice: { color: ui.noticeInk, backgroundColor: ui.noticeBg },
  info: { color: ui.blue, backgroundColor: ui.infoBg },
  success: { color: ui.green, backgroundColor: ui.successBg },
  error: { color: ui.red, backgroundColor: ui.errorBg },
} as const;

export type CalloutTone = keyof typeof CALLOUT_COLORS;

export const calloutSx = (tone: CalloutTone) => ({
  mt: 1.75,
  py: 1,
  px: 1.5,
  ...CALLOUT_COLORS[tone],
});

export const calloutLinkSx = {
  ...linkSx,
  color: "inherit",
  display: "inline-flex",
  alignItems: "center",
  minHeight: { xs: 44, md: 36 },
  "&:hover": { textDecorationThickness: "2px" },
} as const;
