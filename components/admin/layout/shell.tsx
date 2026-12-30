"use client";

import { buttonVariants } from "@/components/admin/ui/button";
import { useSession } from "@/lib/session";
import { useState } from "react";
import { Footer } from "./footer";
import { Header } from "./header";
import { Sidebar } from "./sidebar";

export function AdminShell({ children }: { children: React.ReactNode }) {
  const { user, loading } = useSession();
  const [isOpen, setIsOpen] = useState(false); // mobile drawer
  const [isCollapsed, setIsCollapsed] = useState(false); // desktop rail

  // The API checks the role on every call. This only decides what to show.
  if (loading) return null;
  if (user?.role !== "officer")
    return (
      <main className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="text-xl font-semibold">Officers only</h1>
        <p className="text-sm text-muted-foreground">
          {user
            ? `You are signed in as ${user.name}, who is a member. Sign in with an officer account to continue.`
            : "Sign in with an officer account to continue."}
        </p>
        <div className="flex gap-2">
          <a href="/login/?next=/admin/" className={buttonVariants()}>
            Sign in as officer
          </a>
          <a href="/" className={buttonVariants({ variant: "outline" })}>
            Member site
          </a>
        </div>
      </main>
    );

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar isOpen={isOpen} isCollapsed={isCollapsed} onClose={() => setIsOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Header
          isCollapsed={isCollapsed}
          onOpen={() => setIsOpen(true)}
          onToggleCollapse={() => setIsCollapsed((v) => !v)}
        />
        <main className="flex-1 overflow-y-auto p-4 lg:p-6">
          {children}
          <Footer />
        </main>
      </div>
    </div>
  );
}
