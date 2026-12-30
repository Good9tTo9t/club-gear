"use client";

import { DataTable, Stacked } from "@/components/admin/data-table";
import { PageHeader } from "@/components/admin/layout/page-header";
import { Modal } from "@/components/admin/modal";
import { Tabs } from "@/components/admin/tabs";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Card } from "@/components/admin/ui/card";
import { Input } from "@/components/admin/ui/input";
import { useAdminData } from "@/components/admin/use-admin";
import type { Report } from "@/lib/api";
import { useState } from "react";

const statuses = {
  open: { label: "New", badge: "warning" },
  in_repair: { label: "In repair", badge: "info" },
  resolved: { label: "Resolved", badge: "success" },
} as const;
type Filter = "all" | keyof typeof statuses;

export default function ReportsPage() {
  const { data, busy, run } = useAdminData<{ reports: Report[] }>("/admin/reports");
  const [filter, setFilter] = useState<Filter>("all");
  const [dialog, setDialog] = useState<{ report: Report; action: "repair" | "resolve" } | null>(null);
  const [units, setUnits] = useState(1);
  const [note, setNote] = useState("");

  const reports = data?.reports ?? null;
  const rows = reports?.filter((r) => filter === "all" || r.status === filter) ?? null;

  const open = (report: Report, action: "repair" | "resolve") => {
    setUnits(1);
    setNote("");
    setDialog({ report, action });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Problem reports"
        description="Units sent to repair cannot be borrowed until the report is resolved."
      />
      <Card>
        <div className="p-5">
          <Tabs
            value={filter}
            onChange={setFilter}
            options={[
              { id: "all", label: "All", count: reports?.length },
              ...(Object.keys(statuses) as (keyof typeof statuses)[]).map((id) => ({
                id,
                label: statuses[id].label,
                count: reports?.filter((r) => r.status === id).length,
              })),
            ]}
          />
        </div>
        <DataTable
          rows={rows}
          empty="No reports here"
          columns={[
            { header: "Equipment", cell: (r) => <span className="font-medium">{r.equipment_name}</span> },
            {
              header: "Problem",
              cell: (r) => (
                <div className="min-w-56 max-w-md break-words">
                  {r.description}
                  {r.resolution_note && (
                    <p className="text-xs text-muted-foreground">Fix: {r.resolution_note}</p>
                  )}
                </div>
              ),
            },
            {
              header: "Reported by",
              cell: (r) => <Stacked main={r.user_name} sub={`@${r.username}`} />,
            },
            {
              header: "Status",
              cell: (r) => (
                <Badge variant={statuses[r.status].badge} className="whitespace-nowrap">
                  {statuses[r.status].label}
                  {r.status === "in_repair" && ` (${r.units_out})`}
                </Badge>
              ),
            },
            {
              header: "Actions",
              right: true,
              cell: (r) =>
                r.status !== "resolved" && (
                  <div className="flex justify-end gap-2">
                    {r.status === "open" && (
                      <Button size="sm" variant="outline" disabled={busy} onClick={() => open(r, "repair")}>
                        Send to repair
                      </Button>
                    )}
                    <Button size="sm" disabled={busy} onClick={() => open(r, "resolve")}>
                      Resolve
                    </Button>
                  </div>
                ),
            },
          ]}
        />
      </Card>

      {dialog && (
        <Modal
          title={dialog.action === "repair" ? "Send to repair" : "Resolve report"}
          onClose={() => setDialog(null)}
        >
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              const { report, action } = dialog;
              const ok = await run(
                `/admin/reports/${report.id}`,
                "POST",
                action === "repair" ? { action, units } : { action, note },
                action === "repair" ? "Units taken out of the available stock." : "Report resolved.",
              );
              if (ok) setDialog(null);
            }}
          >
            <p className="text-sm text-muted-foreground">
              {dialog.report.equipment_name}: {dialog.report.description}
            </p>
            {dialog.action === "repair" ? (
              <Input
                label="Units to take out"
                type="number"
                required
                min={1}
                max={dialog.report.equipment_quantity}
                hint={`The club owns ${dialog.report.equipment_quantity}.`}
                value={Number.isNaN(units) ? "" : units}
                onChange={(e) => setUnits(e.target.valueAsNumber)}
              />
            ) : (
              <Input
                label="Note (optional)"
                maxLength={200}
                hint={
                  dialog.report.units_out
                    ? `The member will see this. ${dialog.report.units_out} in repair will be available again.`
                    : "The member will see this."
                }
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDialog(null)}>
                Cancel
              </Button>
              <Button isLoading={busy}>
                {dialog.action === "repair" ? "Send to repair" : "Resolve report"}
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
