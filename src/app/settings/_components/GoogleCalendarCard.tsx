"use client";

import { useState, useTransition } from "react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Alert,
  Box,
  Button,
  Collapse,
  FormControlLabel,
  Link,
  Stack,
  Switch,
  Typography,
} from "@mui/material";
import dayjs from "dayjs";
import { SettingsSection } from "@/components/ui/SettingsSection";
import { ui, fonts } from "@/theme/tokens";
import type { GoogleCalendarProblem, GoogleCalendarStatus } from "@/lib/googleCalendarConnection";
import {
  connectGoogleCalendar,
  disconnectGoogleCalendar,
  toggleGoogleCalendarSync,
} from "@/lib/actions/settingsActions";

const SETTINGS_PATH = "/settings";
const CREDENTIALS_CONSOLE_URL = "https://console.cloud.google.com/apis/credentials";
const CALENDAR_API_LIBRARY_URL = "https://console.cloud.google.com/apis/library/calendar-json.googleapis.com";
const CONSENT_AUDIENCE_URL = "https://console.cloud.google.com/auth/audience";
const CALLBACK_PATH_SUFFIX = /\/api\/auth\/callback\/google$/;
const ATTEMPT_TIME_FORMAT = "HH:mm";
const SYNC_FAILED_MESSAGE = "The sync setting could not be saved.";
const DISCONNECT_FAILED_MESSAGE = "Google Calendar could not be disconnected.";
const DEFAULT_CALLBACK_FAILURE_TEXT = "The connection did not complete.";
const CALLBACK_FAILURE_TEXT: Record<string, string> = {
  OAuthCallbackError:
    "Google sent us back with an error. Usually the redirect URI is not authorized, the client secret is wrong, or the Gmail account is not a test user.",
  OAuthAccountNotLinked: "That Google account is already linked to another user of this app.",
  AccessDenied: "Google reported that access was denied.",
  Configuration: "The callback failed on the server. The dev server log has the details.",
};

interface Props {
  googleCalendar: GoogleCalendarStatus;
}

interface ConnectedControlsProps {
  status: GoogleCalendarStatus;
  busy: boolean;
  syncing: boolean;
  onToggle: (enabled: boolean) => void;
  onDisconnect: () => void;
}

function Mono({ children }: { children: ReactNode }) {
  return (
    <Box component="code" sx={{ fontFamily: fonts.mono, fontSize: "0.8125rem", color: ui.text, wordBreak: "break-all" }}>
      {children}
    </Box>
  );
}

function ConsoleLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} target="_blank" rel="noreferrer">
      {children}
    </Link>
  );
}

function ConsoleSteps({ callbackUrl, testUserEmail }: { callbackUrl: string; testUserEmail: string | null }) {
  const origin = callbackUrl.replace(CALLBACK_PATH_SUFFIX, "");
  return (
    <Stack component="ol" spacing={0.75} sx={{ m: 0, pl: 2.5 }}>
      <Typography component="li" variant="body2">
        <ConsoleLink href={CREDENTIALS_CONSOLE_URL}>Credentials</ConsoleLink>: open the OAuth client (type Web
        application), add <Mono>{callbackUrl}</Mono> under Authorized redirect URIs and <Mono>{origin}</Mono> under
        Authorized JavaScript origins.
      </Typography>
      <Typography component="li" variant="body2">
        <ConsoleLink href={CALENDAR_API_LIBRARY_URL}>Google Calendar API</ConsoleLink>: press Enable in the same
        project.
      </Typography>
      <Typography component="li" variant="body2">
        <ConsoleLink href={CONSENT_AUDIENCE_URL}>Audience</ConsoleLink>: while the app is in Testing, add{" "}
        {testUserEmail ? <Mono>{testUserEmail}</Mono> : "your Gmail address"} as a test user, or publish the app.
      </Typography>
      <Typography component="li" variant="body2">
        <Mono>GOOGLE_CLIENT_ID</Mono> and <Mono>GOOGLE_CLIENT_SECRET</Mono> in <Mono>.env</Mono> must come from that
        client. Restart the dev server after changing them.
      </Typography>
    </Stack>
  );
}

function ProblemAlert({
  problem,
  status,
  onDismiss,
}: {
  problem: GoogleCalendarProblem;
  status: GoogleCalendarStatus;
  onDismiss: () => void;
}) {
  const steps = <ConsoleSteps callbackUrl={status.callbackUrl} testUserEmail={status.testUserEmail} />;
  switch (problem.kind) {
    case "callback-failed":
      return (
        <Alert severity="error" onClose={onDismiss} sx={{ mb: 2 }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            {CALLBACK_FAILURE_TEXT[problem.errorType] ?? DEFAULT_CALLBACK_FAILURE_TEXT} (
            <Mono>{problem.errorType}</Mono>)
          </Typography>
          {steps}
        </Alert>
      );
    case "attempt-unfinished":
      return (
        <Alert severity="warning" sx={{ mb: 2 }}>
          <Typography variant="body2" sx={{ mb: 1 }}>
            The attempt from {dayjs(problem.startedAt).format(ATTEMPT_TIME_FORMAT)} never came back from Google. If
            Google showed an error page, these are the fixes:
          </Typography>
          {steps}
        </Alert>
      );
    case "sign-in-only":
      return (
        <Alert severity="info" sx={{ mb: 2 }}>
          Google is linked for signing in only. Connect again to allow calendar access.
        </Alert>
      );
    case "api-disabled":
      return (
        <Alert severity="error" sx={{ mb: 2 }}>
          Connected, but the Google Calendar API is turned off in this project.{" "}
          <ConsoleLink href={problem.activationUrl ?? CALENDAR_API_LIBRARY_URL}>Enable it</ConsoleLink>, wait a
          minute, then reload this page.
        </Alert>
      );
    case "token-rejected":
      return (
        <Alert severity="error" sx={{ mb: 2 }}>
          Google no longer accepts the saved token. Disconnect and connect again. <Mono>{problem.detail}</Mono>
        </Alert>
      );
    case "request-failed":
      return (
        <Alert severity="warning" sx={{ mb: 2 }}>
          Google Calendar could not be reached right now. <Mono>{problem.detail}</Mono>
        </Alert>
      );
  }
}

function ConnectButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="contained" disabled={pending}>
      {pending ? "Opening Google…" : "Connect Google Calendar"}
    </Button>
  );
}

function DisconnectedControls({ status, hideChecklist }: { status: GoogleCalendarStatus; hideChecklist: boolean }) {
  const [checklistOpen, setChecklistOpen] = useState(false);
  return (
    <>
      <form action={connectGoogleCalendar}>
        <ConnectButton />
      </form>
      {!hideChecklist && (
        <>
          <Button
            size="small"
            color="inherit"
            onClick={() => setChecklistOpen((open) => !open)}
            aria-expanded={checklistOpen}
            sx={{ mt: 1, px: 0 }}
          >
            {checklistOpen ? "Hide the Google Cloud checklist" : "Google Cloud checklist"}
          </Button>
          <Collapse in={checklistOpen}>
            <Box sx={{ mt: 1 }}>
              <ConsoleSteps callbackUrl={status.callbackUrl} testUserEmail={status.testUserEmail} />
            </Box>
          </Collapse>
        </>
      )}
    </>
  );
}

function ConnectedControls({ status, busy, syncing, onToggle, onDisconnect }: ConnectedControlsProps) {
  return (
    <>
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ mb: 1 }}>
        <Typography variant="body2" sx={{ flexGrow: 1, minWidth: 0 }}>
          Connected
          {status.email && (
            <>
              {" "}
              as <Mono>{status.email}</Mono>
            </>
          )}
        </Typography>
        <Button
          size="small"
          color="inherit"
          disabled={busy}
          onClick={onDisconnect}
          sx={{ color: ui.textMuted, flexShrink: 0 }}
        >
          Disconnect
        </Button>
      </Stack>
      <FormControlLabel
        control={
          <Switch
            checked={syncing}
            onChange={(event) => onToggle(event.target.checked)}
            disabled={busy}
            color="primary"
          />
        }
        label={<Typography variant="body2">{syncing ? "Sync on" : "Sync off"}</Typography>}
      />
      <Typography variant="caption" color="text.secondary" display="block">
        Entries that already exist here are copied the next time you edit them. Google events show up within a minute.
      </Typography>
    </>
  );
}

const attemptNeedsSteps = (problem: GoogleCalendarProblem | null) =>
  problem?.kind === "callback-failed" || problem?.kind === "attempt-unfinished";

export function GoogleCalendarCard({ googleCalendar }: Props) {
  const router = useRouter();
  const [syncing, setSyncing] = useState(googleCalendar.syncEnabled);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const runSettingChange = (change: () => Promise<void>, revert: () => void, failureMessage: string) => {
    setError(null);
    startTransition(async () => {
      try {
        await change();
      } catch {
        revert();
        setError(failureMessage);
      }
    });
  };

  const handleToggle = (enabled: boolean) => {
    setSyncing(enabled);
    runSettingChange(() => toggleGoogleCalendarSync(enabled), () => setSyncing(!enabled), SYNC_FAILED_MESSAGE);
  };

  const handleDisconnect = () => runSettingChange(disconnectGoogleCalendar, () => undefined, DISCONNECT_FAILED_MESSAGE);

  return (
    <SettingsSection
      title="Google Calendar"
      description="New interviews and events go into your Google Calendar, and your upcoming Google events show up in the interviews calendar."
    >
        {error && (
          <Alert severity="error" onClose={() => setError(null)} sx={{ mb: 2 }}>
            {error}
          </Alert>
        )}

        {googleCalendar.problem && (
          <ProblemAlert
            problem={googleCalendar.problem}
            status={googleCalendar}
            onDismiss={() => router.replace(SETTINGS_PATH)}
          />
        )}

        {googleCalendar.connected ? (
          <ConnectedControls
            status={googleCalendar}
            busy={isPending}
            syncing={syncing}
            onToggle={handleToggle}
            onDisconnect={handleDisconnect}
          />
        ) : (
          <DisconnectedControls status={googleCalendar} hideChecklist={attemptNeedsSteps(googleCalendar.problem)} />
        )}
    </SettingsSection>
  );
}
