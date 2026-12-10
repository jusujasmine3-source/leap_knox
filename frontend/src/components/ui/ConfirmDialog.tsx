"use client";

import { Button } from "./Button";
import { Dialog } from "./Dialog";
import { AlertTriangle } from "lucide-react";

export interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title?: string;
  message?: string;
  confirmLabel?: string;
  confirmVariant?: "danger" | "primary" | "secondary";
  loading?: boolean;
}

/**
 * Confirmation dialog for destructive actions.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title = "Confirm action",
  message,
  confirmLabel = "Confirm",
  confirmVariant = "danger",
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog open={open} onClose={onClose} title={title}>
      {message && <p className="text-text-muted">{message}</p>}
      <div className="flex justify-end gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={onClose}
          disabled={loading}
        >
          Cancel
        </Button>
        <Button
          variant={confirmVariant}
          size="sm"
          onClick={onConfirm}
          loading={loading}
        >
          {confirmLabel}
        </Button>
      </div>
      {message && (
        <AlertTriangle
          className="absolute -top-5 right-5 text-warning"
          size={18}
          aria-hidden
        />
      )}
    </Dialog>
  );
}