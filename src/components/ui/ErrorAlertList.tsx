"use client";

import { Alert } from "@mui/material";

interface ErrorAlertListProps {
  errors: string[];
  onDismiss: (index: number) => void;
}

const BOARD_NOT_FOUND = /^([^:]+): HTTP 404 for \S+$/;

const readableError = (message: string) => message.replace(BOARD_NOT_FOUND, "$1 returned 404 for this search.");

export function ErrorAlertList({ errors, onDismiss }: ErrorAlertListProps) {
  if (!errors.length) return null;
  return (
    <>
      {errors.map((message, index) => (
        <Alert
          key={index}
          severity="error"
          sx={{ mb: 1 }}
          onClose={() => onDismiss(index)}
        >
          {readableError(message)}
        </Alert>
      ))}
    </>
  );
}
