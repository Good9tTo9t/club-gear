"use client";

import { DataTable, Stacked } from "@/components/admin/data-table";
import { PageHeader } from "@/components/admin/layout/page-header";
import { Avatar } from "@/components/admin/ui/avatar";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Card } from "@/components/admin/ui/card";
import { Input } from "@/components/admin/ui/input";
import { useAdminData } from "@/components/admin/use-admin";
import type { Account } from "@/lib/api";
import { useSession } from "@/lib/session";
import { Search } from "lucide-react";
import { useState } from "react";

export default function AccountsPage() {
  const { user: me } = useSession();
  const { data, busy, run } = useAdminData<{ users: Account[] }>("/admin/users");
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const rows =
    data?.users.filter((u) => !q || `${u.name} ${u.username}`.toLowerCase().includes(q)) ?? null;

  const update = (u: Account, changes: { role?: string; active?: boolean }, done: string) =>
    run(`/admin/users/${u.id}`, "PUT", { role: u.role, active: !!u.active, ...changes }, done);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Accounts"
        description="Choose who can manage equipment, and disable accounts that should not borrow."
      />
      <Card>
        <div className="p-5 md:w-80">
          <Input
            icon={<Search className="h-4 w-4" />}
            aria-label="Search accounts"
            placeholder="Search accounts"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <DataTable
          rows={rows}
          empty="No accounts found"
          columns={[
            {
              header: "Member",
              cell: (u) => (
                <div className="flex items-center gap-3">
                  <Avatar name={u.name} size="sm" />
                  <Stacked main={u.name} sub={`@${u.username}`} />
                </div>
              ),
            },
            {
              header: "Role",
              cell: (u) => (
                <Badge variant={u.role === "officer" ? "default" : "secondary"}>
                  {u.role === "officer" ? "Officer" : "Member"}
                </Badge>
              ),
            },
            { header: "Active loans", cell: (u) => u.active_loans },
            {
              header: "Status",
              cell: (u) => (
                <Badge variant={u.active ? "success" : "destructive"}>
                  {u.active ? "Active" : "Disabled"}
                </Badge>
              ),
            },
            {
              header: "Actions",
              right: true,
              cell: (u) =>
                u.id === me?.id ? (
                  <span className="text-xs text-muted-foreground">You</span>
                ) : u.is_demo ? (
                  <span className="text-xs text-muted-foreground">Shared demo account</span>
                ) : (
                  <div className="flex justify-end gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        u.role === "officer"
                          ? update(u, { role: "member" }, `${u.name} is now a member.`)
                          : update(u, { role: "officer" }, `${u.name} is now an officer.`)
                      }
                    >
                      {u.role === "officer" ? "Make member" : "Make officer"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() =>
                        update(
                          u,
                          { active: !u.active },
                          u.active ? `${u.name} is disabled.` : `${u.name} is active again.`,
                        )
                      }
                    >
                      {u.active ? "Disable" : "Enable"}
                    </Button>
                  </div>
                ),
            },
          ]}
        />
      </Card>
    </div>
  );
}
