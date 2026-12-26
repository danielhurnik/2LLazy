"use client";

import { useActionState, useTransition, useState } from "react";
import { useTimedMessage } from "./useTimedMessage";
import type { ReactNode } from "react";
import {
  Box,
  Typography,
  Button,
  Stack,
  Alert,
  CircularProgress,
  IconButton,
  Tooltip,
} from "@mui/material";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import DeleteOutlineRoundedIcon from "@mui/icons-material/DeleteOutlineRounded";
import { SettingsSection } from "@/components/ui/SettingsSection";
import { ui, fonts } from "@/theme/tokens";
import type { UploadedFile } from "@/types";
import { uploadCvAction, deleteUploadedFileAction } from "@/lib/actions/settingsActions";

const UPLOAD_INPUT_ID = "cv-upload-input";
const ACCEPTED_FILE_TYPES = ".pdf,.docx,.doc,.txt";
const BYTES_PER_KILOBYTE = 1024;
const MESSAGE_VISIBLE_MS = 6000;
const DELETE_FAILED_MESSAGE = "File could not be deleted. Try again.";

const formatKilobytes = (bytes: number) => `${(bytes / BYTES_PER_KILOBYTE).toFixed(1)} KB`;

interface Props {
  uploadedFiles: UploadedFile[];
}

function InlineCode({ children }: { children: ReactNode }) {
  return (
    <Box component="code" sx={{ fontFamily: fonts.mono, fontSize: "0.8125rem", color: ui.text }}>
      {children}
    </Box>
  );
}

function UploadedFileRow({
  file,
  isDeleting,
  onDelete,
}: {
  file: UploadedFile;
  isDeleting: boolean;
  onDelete: (id: string) => void;
}) {
  return (
    <Stack
      direction="row"
      alignItems="center"
      spacing={1.5}
      sx={{ py: 1, borderTop: `1px solid ${ui.line}`, "&:last-of-type": { borderBottom: `1px solid ${ui.line}` } }}
    >
      <Typography sx={{ minWidth: 0, flexGrow: 1 }}>
        {file.filename}
      </Typography>
      <Typography variant="body2" sx={{ color: ui.textMuted, flexShrink: 0, fontVariantNumeric: "tabular-nums" }}>
        {formatKilobytes(file.size)}
      </Typography>
      <Tooltip title="Delete file">
        <span>
          <IconButton
            size="small"
            disabled={isDeleting}
            onClick={() => onDelete(file.id)}
            aria-label={`Delete ${file.filename}`}
            sx={{ "&:hover": { color: ui.red } }}
          >
            {isDeleting ? (
              <CircularProgress size={14} color="inherit" />
            ) : (
              <DeleteOutlineRoundedIcon fontSize="small" />
            )}
          </IconButton>
        </span>
      </Tooltip>
    </Stack>
  );
}

export function CvDocumentsCard({ uploadedFiles }: Props) {
  const { message, showMessage, clearMessage } = useTimedMessage(MESSAGE_VISIBLE_MS);
  const [, uploadFormAction, isUploading] = useActionState(
    async (previous: Awaited<ReturnType<typeof uploadCvAction>> | null, formData: FormData) => {
      clearMessage();
      const result = await uploadCvAction(previous, formData);
      if (result.error) showMessage("error", result.error);
      else if (result.filename) showMessage("success", `Uploaded: ${result.filename}`);
      return result;
    },
    null,
  );
  const [deletingFileId, setDeletingFileId] = useState<string | null>(null);
  const [, startDeleteTransition] = useTransition();
  const hasFiles = uploadedFiles.length > 0;

  const handleDelete = (id: string) => {
    clearMessage();
    setDeletingFileId(id);
    startDeleteTransition(async () => {
      try {
        const result = await deleteUploadedFileAction(id);
        if (result.error) showMessage("error", result.error);
      } catch {
        showMessage("error", DELETE_FAILED_MESSAGE);
      } finally {
        setDeletingFileId(null);
      }
    });
  };

  return (
    <SettingsSection
      title="CV and documents"
      description={
        <>
          Your most recently uploaded file is used as your CV. Accepted:{" "}
          <InlineCode>{ACCEPTED_FILE_TYPES.replaceAll(",", ", ")}</InlineCode>
        </>
      }
    >
        {message && (
          <Alert severity={message.type} onClose={clearMessage} sx={{ mb: 2 }}>
            {message.text}
          </Alert>
        )}

        <form action={uploadFormAction}>
          <input
            id={UPLOAD_INPUT_ID}
            type="file"
            name="file"
            accept={ACCEPTED_FILE_TYPES}
            style={{ display: "none" }}
            onChange={(e) => {
              if (e.target.files?.[0]) {
                e.target.form?.requestSubmit();
              }
            }}
          />
          <Button
            component="label"
            htmlFor={UPLOAD_INPUT_ID}
            variant="outlined"
            startIcon={isUploading ? <CircularProgress size={16} /> : <UploadFileIcon />}
            disabled={isUploading}
            sx={{ mb: 2 }}
          >
            {isUploading ? "Uploading…" : "Upload file"}
          </Button>
        </form>

        <Stack>
          {uploadedFiles.map((file) => (
            <UploadedFileRow
              key={file.id}
              file={file}
              isDeleting={deletingFileId === file.id}
              onDelete={handleDelete}
            />
          ))}
          {!hasFiles && (
            <Typography variant="body2" color="text.secondary">
              No files uploaded yet.
            </Typography>
          )}
        </Stack>
    </SettingsSection>
  );
}
