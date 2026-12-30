"use client";

import { cn } from "@/lib/utils";
import { Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { UserMenu } from "./user-menu";

interface HeaderProps {
  isCollapsed: boolean;
  onOpen: () => void;
  onToggleCollapse: () => void;
}

export function Header({ isCollapsed, onOpen, onToggleCollapse }: HeaderProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const actionButton =
    "flex h-9 w-9 items-center justify-center rounded-lg border border-border/80 bg-background text-muted-foreground shadow-card transition-colors hover:border-primary/30 hover:bg-primary/5 hover:text-primary";

  return (
    <header className="sticky top-0 z-30 border-b border-border/80 bg-card/95 px-4 backdrop-blur lg:px-5">
      <div className="flex h-[68px] items-center justify-between gap-3">
        <button onClick={onOpen} className={cn(actionButton, "lg:hidden")} aria-label="Open sidebar">
          <Menu className="h-5 w-5" />
        </button>
        <button
          onClick={onToggleCollapse}
          className={cn(actionButton, "hidden lg:flex")}
          aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isCollapsed ? <PanelLeftOpen className="h-4 w-4" /> : <PanelLeftClose className="h-4 w-4" />}
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
            className={actionButton}
            aria-label="Toggle theme"
          >
            <Sun className="hidden h-4 w-4 dark:block" />
            <Moon className="h-4 w-4 dark:hidden" />
          </button>
          <UserMenu />
        </div>
      </div>
    </header>
  );
}
