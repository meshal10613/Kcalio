"use client";

import { AlertTriangle, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface SessionLimitModalProps {
  open: boolean;
  activeSessions?: number;
  maxSessions?: number;
  isSubmitting?: boolean;
  onConfirmContinue: () => void;
  onCancelSkip: () => void;
}

export function SessionLimitModal({
  open,
  activeSessions = 3,
  maxSessions = 3,
  isSubmitting = false,
  onConfirmContinue,
  onCancelSkip,
}: SessionLimitModalProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !isSubmitting) {
          onCancelSkip();
        }
      }}
    >
      <DialogContent className="sm:max-w-md" showCloseButton={!isSubmitting}>
        <DialogHeader>
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-amber-500/15">
              <AlertTriangle className="size-5" aria-hidden="true" />
            </div>
            <DialogTitle className="text-lg">
              Maximum Active Sessions Reached
            </DialogTitle>
          </div>
          <DialogDescription className="pt-1 leading-relaxed">
            You already have{" "}
            <strong className="text-foreground">
              {activeSessions} of {maxSessions} active sessions
            </strong>{" "}
            signed in across devices. If you press{" "}
            <strong className="text-foreground">Continue</strong>, all previous
            sessions will be deleted and you will be signed in on this device.
            If you choose <strong className="text-foreground">Skip / No</strong>,
            you will stay signed out here.
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onCancelSkip}
          >
            Skip / No
          </Button>
          <Button
            type="button"
            disabled={isSubmitting}
            onClick={onConfirmContinue}
            className="gap-1.5"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Signing in...
              </>
            ) : (
              "Continue & Sign In"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
