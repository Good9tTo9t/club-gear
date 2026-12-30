"use client";

import { Modal } from "@/components/admin/modal";
import { PageHeader } from "@/components/admin/layout/page-header";
import { RequestsTable } from "@/components/admin/requests-table";
import { Button, buttonVariants } from "@/components/admin/ui/button";
import { Card, CardHeader, CardTitle } from "@/components/admin/ui/card";
import { GradientCard } from "@/components/admin/ui/gradient-card";
import { useAdminData } from "@/components/admin/use-admin";
import type { LoanRequest, Report } from "@/lib/api";
import { today } from "@/lib/dates";
import { AlertTriangle, ClipboardList, Package, RotateCcw, Wrench } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function DashboardPage() {
  const { data, busy, run } = useAdminData<{ requests: LoanRequest[] }>("/admin/requests");
  const reports = useAdminData<{ reports: Report[] }>("/admin/reports");
  const [resetting, setResetting] = useState(false);

  const requests = data?.requests ?? null;
  const pending = requests?.filter((r) => r.status === "pending") ?? null;
  const overdue = requests?.filter((r) => r.overdue) ?? null;
  const onLoan = requests?.filter((r) => r.status === "approved" && r.start_date <= today());
  const openReports = reports.data?.reports.filter((r) => r.status !== "resolved");

  const stats = [
    { title: "Waiting for approval", value: pending?.length, icon: ClipboardList, variant: "primary", href: "/admin/requests/" },
    { title: "On loan now", value: onLoan?.length, icon: Package, variant: "info", href: "/admin/requests/?status=loan" },
    { title: "Overdue", value: overdue?.length, icon: AlertTriangle, variant: "danger", href: "/admin/requests/?status=overdue" },
    { title: "Unresolved problems", value: openReports?.length, icon: Wrench, variant: "warning", href: "/admin/reports/" },
  ] as const;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        description="What needs your attention today."
        actions={
          <Button variant="outline" onClick={() => setResetting(true)}>
            <RotateCcw className="h-4 w-4" />
            Reset demo data
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map(({ title, value, icon: Icon, variant, href }) => (
          <Link key={title} href={href} className="rounded-xl">
            <GradientCard
              title={title}
              value={value ?? "…"}
              icon={<Icon className="h-4 w-4" />}
              variant={variant}
            />
          </Link>
        ))}
      </div>

      <Card>
        <CardHeader className="flex items-center justify-between pb-4">
          <CardTitle>Waiting for approval</CardTitle>
          <Link href="/admin/requests/" className={buttonVariants({ variant: "link", size: "sm" })}>
            All requests
          </Link>
        </CardHeader>
        <RequestsTable rows={pending} empty="Nothing to approve" busy={busy} run={run} />
      </Card>

      {!!overdue?.length && (
        <Card>
          <CardHeader className="pb-4">
            <CardTitle>Overdue</CardTitle>
          </CardHeader>
          <RequestsTable rows={overdue} empty="" busy={busy} run={run} />
        </Card>
      )}

      {resetting && (
        <Modal title="Reset demo data?" onClose={() => setResetting(false)}>
          <p className="text-sm text-muted-foreground">
            This deletes all current equipment, requests and reports, including ones made by real
            accounts, and restores the sample data. Accounts are kept. It cannot be undone.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetting(false)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              isLoading={busy}
              onClick={async () => {
                await run("/admin/reset", "POST", {}, "Sample data restored.");
                await reports.load();
                setResetting(false);
              }}
            >
              Reset data
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
