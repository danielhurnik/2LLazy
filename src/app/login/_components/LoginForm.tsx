"use client";

import { Alert, Box, Button, TextField, Typography } from "@mui/material";
import GoogleIcon from "@mui/icons-material/Google";
import { signIn } from "next-auth/react";
import { useState, type SubmitEvent } from "react";
import { Wordmark } from "@/components/ui/Wordmark";
import { ui } from "@/theme/tokens";

const POST_LOGIN_PATH = "/";
const CREDENTIALS_MISMATCH_MESSAGE = "That email and password don't match.";
const SIGN_IN_FAILED_MESSAGE = "Sign-in failed. Please try again.";

interface LoginFormProps {
  error?: string;
}

function HairlineRule() {
  return <Box sx={{ flex: 1, height: "1px", bgcolor: ui.line }} />;
}

export function LoginForm({ error }: LoginFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [credentialsError, setCredentialsError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleCredentialsSubmit(event: SubmitEvent) {
    event.preventDefault();
    setCredentialsError("");
    setSubmitting(true);
    const result = await signIn("credentials", {
      email,
      password,
      callbackUrl: POST_LOGIN_PATH,
      redirect: false,
    }).finally(() => setSubmitting(false));
    if (result?.error) {
      setCredentialsError(CREDENTIALS_MISMATCH_MESSAGE);
      return;
    }
    window.location.href = result?.url ?? POST_LOGIN_PATH;
  }

  const visibleError = credentialsError || (error ? SIGN_IN_FAILED_MESSAGE : "");

  return (
    <Box
      component="main"
      sx={{
        minHeight: "100dvh",
        display: "grid",
        alignContent: { xs: "start", md: "center" },
        justifyContent: "center",
        gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "400px 360px" },
        columnGap: 15,
        rowGap: 3,
        px: 2,
        py: { xs: 2, md: 6 },
      }}
    >
      <Box>
        <Box sx={{ display: "flex", alignItems: "center", height: 64, px: 2, backgroundColor: ui.masthead }}>
          <Wordmark />
        </Box>
        <Typography
          variant="h1"
          sx={{ mt: 3, fontSize: { xs: "1.875rem", md: "3.5rem" }, lineHeight: { xs: "36px", md: "60px" } }}
        >
          For people too lazy to apply by hand.
        </Typography>
        <Typography sx={{ mt: 1.5, color: ui.textMuted }}>
          Searches seven Czech job boards at once, ranks what fits, and keeps track of
          everything you send.
        </Typography>
      </Box>

      <Box sx={{ alignSelf: "center" }}>
        <Button
          variant="outlined"
          size="large"
          fullWidth
          onClick={() => signIn("google", { callbackUrl: POST_LOGIN_PATH })}
          startIcon={<GoogleIcon />}
        >
          Continue with Google
        </Button>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, my: 2.5 }}>
          <HairlineRule />
          <Typography variant="body2" sx={{ color: ui.textMuted }}>or with email</Typography>
          <HairlineRule />
        </Box>

        <Box
          component="form"
          onSubmit={handleCredentialsSubmit}
          sx={{ display: "flex", flexDirection: "column", gap: 2 }}
        >
          {visibleError && <Alert severity="error">{visibleError}</Alert>}
          <TextField
            id="login-email"
            label="Email"
            type="email"
            size="small"
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            inputProps={{ "data-testid": "credentials-email" }}
          />
          <TextField
            id="login-password"
            label="Password"
            type="password"
            size="small"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            inputProps={{ "data-testid": "credentials-password" }}
          />
          <Button type="submit" size="large" variant="contained" fullWidth disabled={submitting} aria-busy={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </Button>
        </Box>
      </Box>
    </Box>
  );
}
