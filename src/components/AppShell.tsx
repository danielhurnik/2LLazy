"use client";
import { ReactNode, useState, type MouseEvent } from "react";
import { Avatar, Box, Button, ButtonBase, Drawer, IconButton, Menu, MenuItem, Typography } from "@mui/material";
import MenuRoundedIcon from "@mui/icons-material/MenuRounded";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import type { Session } from "next-auth";
import { ui } from "@/theme/tokens";
import { useScrapeProgress } from "@/context/ScrapeProgressContext";
import { Wordmark } from "@/components/ui/Wordmark";

const HOME_PATH = "/";
const LOGIN_PATH = "/login";
const MAIN_NAV_ID = "main-navigation-sheet";
const COMPACT_BAR_HEIGHT = 60;
const WIDE_BAR_HEIGHT = 72;
const WIDE_ONLY = { xs: "none", md: "flex" } as const;
const COMPACT_ONLY = { xs: "flex", md: "none" } as const;

const contentWidthSx = { width: "100%", maxWidth: 1240, mx: "auto", px: { xs: 2, md: 5 } } as const;
const brandFocusSx = { "&:focus-visible, &.Mui-focusVisible": { outlineColor: ui.brand } } as const;

interface NavItem {
  label: string;
  href: string;
}

const NAV_ITEMS: NavItem[] = [
  { label: "Search jobs", href: HOME_PATH },
  { label: "Saved", href: "/favourites" },
  { label: "Dashboard", href: "/dashboard" },
  { label: "Interviews", href: "/interviews" },
  { label: "Stats", href: "/stats" },
];

const SETTINGS_ITEM: NavItem = { label: "Settings", href: "/settings" };

function isActiveSection(pathname: string, href: string): boolean {
  if (href === HOME_PATH) return pathname === HOME_PATH;
  return pathname === href || pathname.startsWith(`${href}/`);
}

const logOut = () => signOut({ callbackUrl: LOGIN_PATH });

function SearchProgress({ percent }: { percent: number }) {
  return (
    <Box component="span" sx={{ color: ui.brand, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
      {percent}%
    </Box>
  );
}

interface NavLinkProps {
  item: NavItem;
  active: boolean;
  trailing?: ReactNode;
}

function BarLink({ item, active, trailing }: NavLinkProps) {
  return (
    <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, height: "100%" }}>
      <Box
        component={Link}
        href={item.href}
        aria-current={active ? "page" : undefined}
        sx={{
          display: "flex",
          alignItems: "center",
          height: "100%",
          px: 1,
          mx: -1,
          whiteSpace: "nowrap",
          textDecoration: "none",
          color: active ? ui.accentInk : ui.navText,
          fontWeight: active ? 700 : 400,
          boxShadow: active ? `inset 0 -4px ${ui.brand}` : "none",
          "&:hover": active ? undefined : { color: ui.accentInk, boxShadow: `inset 0 -2px ${ui.navText}` },
          "&:focus-visible": { outlineColor: ui.brand, outlineOffset: -3 },
        }}
      >
        {item.label}
      </Box>
      {trailing}
    </Box>
  );
}

function SheetLink({ item, active, trailing, onNavigate }: NavLinkProps & { onNavigate: () => void }) {
  return (
    <ButtonBase
      component={Link}
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      sx={{
        display: "flex",
        justifyContent: "flex-start",
        gap: 1,
        width: "100%",
        minHeight: 48,
        px: 2,
        fontSize: "0.9375rem",
        color: active ? ui.accentInk : ui.navText,
        fontWeight: active ? 700 : 400,
        boxShadow: active ? `inset 4px 0 ${ui.brand}` : "none",
        "&:hover": { backgroundColor: ui.accentHover },
        "&.Mui-focusVisible": { outlineColor: ui.brand, outlineOffset: -3 },
      }}
    >
      {item.label}
      {trailing}
    </ButtonBase>
  );
}

function AccountMenu({ user }: { user: Session["user"] }) {
  const [anchor, setAnchor] = useState<HTMLElement | null>(null);
  return (
    <>
      <IconButton
        aria-label="Account"
        aria-haspopup="menu"
        aria-expanded={anchor !== null}
        onClick={(event: MouseEvent<HTMLElement>) => setAnchor(event.currentTarget)}
        sx={{ p: 0, borderRadius: "50%", ...brandFocusSx }}
      >
        <Avatar src={user.image ?? undefined} alt="">{user.name?.[0]?.toUpperCase()}</Avatar>
      </IconButton>
      <Menu
        anchorEl={anchor}
        open={anchor !== null}
        onClose={() => setAnchor(null)}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
      >
        <Identity user={user} color={ui.textMuted} />
        <MenuItem onClick={logOut}>Log out</MenuItem>
      </Menu>
    </>
  );
}

function Identity({ user, color }: { user: Session["user"]; color: string }) {
  return (
    <Box component="li" role="presentation" sx={{ listStyle: "none", px: 1.5, py: 1, maxWidth: 320, overflowWrap: "anywhere" }}>
      <Typography sx={{ fontWeight: 700 }}>{user.name}</Typography>
      {user.email && <Typography variant="body2" sx={{ color }}>{user.email}</Typography>}
    </Box>
  );
}

interface NavigationSheetProps {
  open: boolean;
  pathname: string;
  user?: Session["user"];
  searchProgress: ReactNode;
  onClose: () => void;
}

function NavigationSheet({ open, pathname, user, searchProgress, onClose }: NavigationSheetProps) {
  return (
    <Drawer
      anchor="top"
      open={open}
      onClose={onClose}
      sx={{ display: { md: "none" }, top: COMPACT_BAR_HEIGHT }}
      slotProps={{ backdrop: { sx: { position: "absolute" } } }}
      PaperProps={{
        id: MAIN_NAV_ID,
        square: true,
        sx: { position: "absolute", maxHeight: "100%", backgroundColor: ui.masthead, color: ui.accentInk, boxShadow: "none" },
      }}
    >
      <Box component="nav" aria-label="Main" sx={{ py: 1 }}>
        {[...NAV_ITEMS, SETTINGS_ITEM].map((item) => (
          <SheetLink
            key={item.href}
            item={item}
            active={isActiveSection(pathname, item.href)}
            trailing={item.href === HOME_PATH ? searchProgress : undefined}
            onNavigate={onClose}
          />
        ))}
      </Box>
      {user && (
        <Box component="ul" sx={{ m: 0, px: 0.5, py: 1, borderTop: `1px solid ${ui.accent}` }}>
          <Identity user={user} color={ui.navText} />
          <Box component="li" sx={{ listStyle: "none" }}>
            <Button onClick={logOut} sx={{ color: ui.accentInk, "&:hover": { backgroundColor: ui.accentHover }, ...brandFocusSx }}>
              Log out
            </Button>
          </Box>
        </Box>
      )}
    </Drawer>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const { scraping, scrapePercent } = useScrapeProgress();
  const { data: session } = useSession();
  const [isSheetOpen, setIsSheetOpen] = useState(false);

  if (pathname.startsWith(LOGIN_PATH)) {
    return <>{children}</>;
  }

  const searchProgress = scraping ? <SearchProgress percent={scrapePercent} /> : null;

  return (
    <>
      <Box component="header" sx={{ backgroundColor: ui.masthead, color: ui.accentInk }}>
        <Box
          sx={{
            ...contentWidthSx,
            display: "flex",
            alignItems: "center",
            justifyContent: { xs: "space-between", md: "flex-start" },
            height: { xs: COMPACT_BAR_HEIGHT, md: WIDE_BAR_HEIGHT },
            gap: { xs: 3, lg: 9 },
          }}
        >
          <Box
            component={Link}
            href={HOME_PATH}
            aria-label="2LLAZY home"
            sx={{ display: "flex", textDecoration: "none", "&:focus-visible": { outlineColor: ui.brand } }}
          >
            <Wordmark />
          </Box>

          <Box component="nav" aria-label="Main" sx={{ display: WIDE_ONLY, height: "100%", gap: { md: 2, lg: 4 } }}>
            {NAV_ITEMS.map((item) => (
              <BarLink
                key={item.href}
                item={item}
                active={isActiveSection(pathname, item.href)}
                trailing={item.href === HOME_PATH ? searchProgress : undefined}
              />
            ))}
          </Box>

          <Box sx={{ display: WIDE_ONLY, alignItems: "center", height: "100%", gap: 2.5, ml: "auto" }}>
            <BarLink item={SETTINGS_ITEM} active={isActiveSection(pathname, SETTINGS_ITEM.href)} />
            {session?.user && <AccountMenu user={session.user} />}
          </Box>

          <Box sx={{ display: COMPACT_ONLY, alignItems: "center", gap: 1 }}>
            {searchProgress}
            <Button
              startIcon={<MenuRoundedIcon />}
              aria-expanded={isSheetOpen}
              aria-controls={isSheetOpen ? MAIN_NAV_ID : undefined}
              onClick={() => setIsSheetOpen(true)}
              sx={{ px: 0.5, color: ui.accentInk, "&:hover": { backgroundColor: ui.accentHover }, ...brandFocusSx }}
            >
              Menu
            </Button>
          </Box>
        </Box>
      </Box>

      <NavigationSheet
        open={isSheetOpen}
        pathname={pathname}
        user={session?.user}
        searchProgress={searchProgress}
        onClose={() => setIsSheetOpen(false)}
      />

      <Box component="main" sx={{ ...contentWidthSx, pt: { xs: 3, md: 5.5 }, pb: { xs: 4, md: 7 } }}>
        {children}
      </Box>
    </>
  );
}
