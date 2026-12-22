"use client";

import { useSyncExternalStore } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

const emptySubscribe = () => () => {};

export function AuthThemeToggler() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="outline"
          size="icon"
          aria-label="Toggle color theme"
          className="size-9 rounded-lg border-border/70 bg-background/80 backdrop-blur-xs"
        >
          {mounted ? (
            isDark ? (
              <Moon className="size-4 text-sky-400" aria-hidden="true" />
            ) : (
              <Sun className="size-4 text-amber-500" aria-hidden="true" />
            )
          ) : (
            <Sun className="size-4 opacity-50" aria-hidden="true" />
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuItem
          onClick={() => setTheme("light")}
          className="flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Sun className="size-4 text-amber-500" aria-hidden="true" />
            Light
          </span>
          {mounted && theme === "light" && (
            <span className="text-xs text-primary font-medium">Active</span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("dark")}
          className="flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Moon className="size-4 text-sky-400" aria-hidden="true" />
            Dark
          </span>
          {mounted && theme === "dark" && (
            <span className="text-xs text-primary font-medium">Active</span>
          )}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setTheme("system")}
          className="flex items-center justify-between"
        >
          <span className="flex items-center gap-2">
            <Monitor className="size-4 text-muted-foreground" aria-hidden="true" />
            System
          </span>
          {mounted && theme === "system" && (
            <span className="text-xs text-primary font-medium">Active</span>
          )}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
