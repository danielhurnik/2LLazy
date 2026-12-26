"use client";
import { Button } from "@mui/material";
import { EmptyState } from "@/components/ui/EmptyState";

export default function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <EmptyState title="Something went wrong" action={<Button variant="contained" onClick={reset}>Try again</Button>}>
      {error.message}
    </EmptyState>
  );
}
