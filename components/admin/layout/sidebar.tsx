"use client";

import { adminNav } from "@/lib/admin-nav";
import { cn } from "@/lib/utils";
import { Package, Store, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

interface SidebarProps {
  isOpen: boolean;
  isCollapsed: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, isCollapsed, onClose }: SidebarProps) {
  const pathname = usePathname();
  const itemClass = (active: boolean) =>
    cn(
      "flex w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors duration-150",
      active
        ? "bg-primary/8 text-primary"
        : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground",
      isCollapsed && "lg:justify-center lg:px-2",
    );
  const labelClass = cn("truncate", isCollapsed && "lg:hidden");

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={onClose} aria-hidden />
      )}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-[252px] flex-col border-r border-sidebar-border bg-sidebar transition-all duration-200",
          "lg:visible lg:relative lg:z-auto lg:translate-x-0",
          isCollapsed && "lg:w-[60px]",
          isOpen ? "translate-x-0" : "invisible -translate-x-full",
        )}
      >
        <div className="flex h-[68px] items-center justify-between border-b border-sidebar-border px-3">
          <Link
            href="/admin/"
            onClick={onClose}
            aria-label="ClubGear officer dashboard"
            className="flex items-center gap-2.5"
          >
            <span className="gradient-primary flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white">
              <Package className="h-5 w-5" />
            </span>
            <span className={labelClass}>
              <span className="block text-[15px] font-bold leading-none">ClubGear</span>
              <span className="mt-1 block text-xs text-muted-foreground">Officer site</span>
            </span>
          </Link>
          <button
            onClick={onClose}
            className="rounded-md p-1 text-muted-foreground hover:text-foreground lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
          {adminNav.map(({ href, title, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              onClick={onClose}
              title={isCollapsed ? title : undefined}
              aria-label={title}
              aria-current={pathname === href ? "page" : undefined}
              className={itemClass(pathname === href)}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className={labelClass}>{title}</span>
            </Link>
          ))}
        </nav>
        <div className="border-t border-sidebar-border px-3 py-3">
          <a href="/" aria-label="Member site" className={itemClass(false)}>
            <Store className="h-4 w-4 shrink-0" />
            <span className={labelClass}>Member site</span>
          </a>
        </div>
      </aside>
    </>
  );
}
