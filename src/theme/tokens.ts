import type { CSSProperties } from "react";

export const ui = {
  bg:          "#FBFAF5",
  surface:     "#FFFFFF",
  raised:      "#E3E9E3",
  hover:       "#E8EFE8",
  line:        "#D1D9D2",
  lineStrong:  "#798880",
  text:        "#172E28",
  textMuted:   "#50635C",
  textFaint:   "#576960",
  accent:      "#00644E",
  accentHover: "#004B3B",
  accentInk:   "#FFFFFF",
  green:       "#00644E",
  red:         "#A12E38",
  orange:      "#914100",
  blue:        "#245793",
  masthead:    "#103E34",
  navText:     "#E0EDE7",
  brand:       "#FFDA69",
  avatar:      "#C9E6D7",
  focus:       "#235ADB",
  warningBg:   "#FFEBCF",
  noticeBg:    "#FFF2DF",
  noticeInk:   "#703707",
  errorBg:     "#FBE4E6",
  infoBg:      "#E4EEFC",
  successBg:   "#DFF2E7",
} as const;

export const fonts = {
  sans: "var(--font-sans), Arial, sans-serif",
  mono: "var(--font-mono), Consolas, monospace",
  display: "var(--font-display), 'Times New Roman', serif",
} as const;

export const COMPACT_SCREEN = "@media (max-width:900.95px)";
const NARROW_DESKTOP = "@media (max-width:1050px)";

export const linkSx = {
  fontFamily: "inherit",
  fontSize: "0.875rem",
  fontWeight: 700,
  lineHeight: "inherit",
  color: ui.accent,
  textDecoration: "underline",
  textDecorationThickness: "1px",
  textUnderlineOffset: "4px",
  verticalAlign: "baseline",
  "&:hover": { backgroundColor: ui.hover },
} as const;

export const capsLabelSx = {
  fontSize: "0.75rem",
  fontWeight: 700,
  lineHeight: 1.5,
  letterSpacing: "1.4px",
  textTransform: "uppercase",
  color: ui.textMuted,
} as const;

export const indexLayoutSx = {
  display: "grid",
  gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "212px minmax(0, 1fr)" },
  columnGap: "56px",
  alignItems: "start",
  [NARROW_DESKTOP]: { columnGap: "28px" },
} as const;

export const listRowSx = {
  borderTop: `1px solid ${ui.line}`,
  py: { xs: 2, md: 3 },
} as const;

export const cssColorVariables: CSSProperties & Record<`--${string}`, string> = {
  "--bg": ui.bg,
  "--text": ui.text,
  "--line-strong": ui.lineStrong,
  "--accent": ui.accent,
  "--accent-ink": ui.accentInk,
  "--focus": ui.focus,
  "--masthead": ui.masthead,
};
