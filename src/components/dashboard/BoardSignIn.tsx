"use client";

import { Box, ButtonBase, Stack, Typography } from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { linkSx, ui } from "@/theme/tokens";
import { calloutLinkSx, calloutSx } from "./panelStyles";
import { hostOfUrl, useBoardSignIns, type BoardSignIn } from "./useBoardSignIns";

const WAITING_FOR_SIGN_IN = ": sign in in the apply window; this updates once you are in";
const SIGNED_IN = ": signed in";
const NOT_SIGNED_IN = " may ask for a CAPTCHA.";

interface BoardSignInLineProps {
  board: BoardSignIn;
  isPending: boolean;
  isInCallout?: boolean;
  onSignIn: (host: string) => void;
}

function describeSignIn(board: BoardSignIn, isPending: boolean): string {
  if (board.signedIn) return SIGNED_IN;
  return isPending ? WAITING_FOR_SIGN_IN : NOT_SIGNED_IN;
}

function BoardSignInLine({ board, isPending, isInCallout = false, onSignIn }: BoardSignInLineProps) {
  const signInLinkSx = isInCallout ? { ...calloutLinkSx, minHeight: 0 } : linkSx;
  return (
    <Typography variant="body2" component="div">
      <Box component="span" sx={{ fontWeight: 700 }}>{board.host}</Box>
      {describeSignIn(board, isPending)}
      {!board.signedIn && !isPending && (
        <Box>
          <ButtonBase aria-label={`Sign in to ${board.host}`} onClick={() => onSignIn(board.host)} sx={signInLinkSx}>
            Sign in
          </ButtonBase>
          {` to ${board.host}`}
        </Box>
      )}
    </Typography>
  );
}

function SignInError({ error }: { error: string | null }) {
  if (!error) return null;
  return (
    <Typography variant="body2" role="alert" sx={{ color: ui.red }}>
      {error}
    </Typography>
  );
}

export function BoardSignInStrip() {
  const { boards, pendingHosts, error, signIn } = useBoardSignIns();
  if (boards.length === 0) return null;

  return (
    <Stack direction="row" alignItems="center" gap={1.5} aria-live="polite" sx={{ maxWidth: { md: 348 } }}>
      <InfoOutlinedIcon sx={{ fontSize: 20, color: ui.accent }} />
      <Stack spacing={0.5} sx={{ minWidth: 0 }}>
        {boards.map((board) => (
          <BoardSignInLine
            key={board.host}
            board={board}
            isPending={board.pending || pendingHosts.has(board.host)}
            onSignIn={signIn}
          />
        ))}
        <SignInError error={error} />
      </Stack>
    </Stack>
  );
}

export function PostingSignInHint({ sourceUrl }: { sourceUrl: string }) {
  const { boards, pendingHosts, error, signIn } = useBoardSignIns();
  const postingHost = hostOfUrl(sourceUrl);
  const board = boards.find((candidate) => candidate.host === postingHost);
  if (!board) return null;

  return (
    <Box sx={calloutSx(board.signedIn ? "success" : "info")}>
      <BoardSignInLine
        board={board}
        isInCallout
        isPending={board.pending || pendingHosts.has(board.host)}
        onSignIn={signIn}
      />
      <SignInError error={error} />
    </Box>
  );
}
