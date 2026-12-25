"use client";

import { motion } from "motion/react";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function LogoutConfirmModal({
  open,
  onOpenChange,
  onConfirm,
  isLoggingOut = false,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  isLoggingOut?: boolean;
}) {
  return (
    <Dialog open={open} onOpenChange={(next) => !isLoggingOut && onOpenChange(next)}>
      <DialogContent className="max-w-[calc(100vw-2rem)] rounded-3xl border-border/70 bg-card p-6 shadow-2xl sm:max-w-sm">
        <div className="flex flex-col items-center text-center">
          <div className="relative mb-4 flex size-16 items-center justify-center">
            <motion.span
              aria-hidden="true"
              initial={{ scale: 0.75, opacity: 0.5 }}
              animate={{ scale: [1, 1.28, 1], opacity: [0.45, 0, 0.45] }}
              transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
              className="absolute inset-0 rounded-full bg-destructive/20"
            />
            <motion.div
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 280, damping: 20 }}
              className="relative flex size-14 items-center justify-center rounded-full border border-destructive/25 bg-destructive/10 text-destructive shadow-xs"
            >
              <motion.div
                animate={{ x: [0, 3, 0] }}
                transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
              >
                <LogOut className="size-6" aria-hidden="true" />
              </motion.div>
            </motion.div>
          </div>

          <DialogHeader className="items-center space-y-1.5 text-center">
            <DialogTitle className="text-lg font-semibold">
              Sign out of Kcalio?
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground">
              Your progress is saved. You can sign back in anytime to continue tracking.
            </DialogDescription>
          </DialogHeader>
        </div>

        <DialogFooter className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-2">
          <Button
            type="button"
            variant="outline"
            disabled={isLoggingOut}
            onClick={() => onOpenChange(false)}
            className="h-11 rounded-xl"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            disabled={isLoggingOut}
            onClick={onConfirm}
            className="h-11 gap-1.5 rounded-xl"
          >
            {isLoggingOut ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Signing out...
              </>
            ) : (
              <>
                <LogOut className="size-4" aria-hidden="true" />
                Sign Out
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
