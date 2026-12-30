"use client";

import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Input } from "@/components/admin/ui/input";
import type { LoanRequest } from "@/lib/api";
import { dateRange, dayCount, shortDate, today } from "@/lib/dates";
import { Check, Undo2, X } from "lucide-react";
import { useState } from "react";
import { DataTable, Stacked } from "./data-table";
import { Modal } from "./modal";

export function RequestStatus({ request: r }: { request: LoanRequest }) {
  if (r.overdue) return <Badge variant="destructive">Overdue</Badge>;
  if (r.status === "pending") return <Badge variant="warning">Pending</Badge>;
  if (r.status === "approved")
    return r.start_date <= today() ? (
      <Badge variant="info">On loan</Badge>
    ) : (
      <Badge variant="success">Approved</Badge>
    );
  if (r.status === "returned") return <Badge variant="secondary">Returned</Badge>;
  if (r.status === "rejected") return <Badge variant="destructive">Rejected</Badge>;
  return <Badge variant="secondary">Cancelled</Badge>;
}

interface Props {
  rows: LoanRequest[] | null;
  empty: string;
  busy: boolean;
  run: (path: string, method: string, body: unknown, done: string) => Promise<boolean>;
}

export function RequestsTable({ rows, empty, busy, run }: Props) {
  const [rejecting, setRejecting] = useState<LoanRequest | null>(null);
  const [note, setNote] = useState("");
  const act = (r: LoanRequest, body: object, done: string) =>
    run(`/admin/requests/${r.id}`, "POST", body, done);

  return (
    <>
      <DataTable
        rows={rows}
        empty={empty}
        columns={[
          {
            header: "Equipment",
            cell: (r) => <Stacked main={`${r.equipment_name} × ${r.quantity}`} sub={r.purpose} />,
          },
          { header: "Member", cell: (r) => <Stacked main={r.user_name} sub={`@${r.username}`} /> },
          {
            header: "Dates",
            cell: (r) => {
              const days = dayCount(r.start_date, r.end_date);
              return (
                <Stacked
                  main={<span className="whitespace-nowrap">{dateRange(r.start_date, r.end_date)}</span>}
                  sub={
                    r.returned_at
                      ? `Returned ${shortDate(r.returned_at)}`
                      : `${days} ${days === 1 ? "day" : "days"}`
                  }
                />
              );
            },
          },
          { header: "Status", cell: (r) => <RequestStatus request={r} /> },
          {
            header: "Actions",
            right: true,
            cell: (r) => (
              <div className="flex justify-end gap-2">
                {r.status === "pending" && (
                  <>
                    <Button
                      size="sm"
                      disabled={busy}
                      onClick={() => act(r, { action: "approve" }, "Request approved.")}
                    >
                      <Check className="h-4 w-4" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => {
                        setNote("");
                        setRejecting(r);
                      }}
                    >
                      <X className="h-4 w-4" />
                      Reject
                    </Button>
                  </>
                )}
                {r.status === "approved" && r.start_date <= today() && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={busy}
                    onClick={() => act(r, { action: "return" }, "Marked as returned.")}
                  >
                    <Undo2 className="h-4 w-4" />
                    Mark returned
                  </Button>
                )}
              </div>
            ),
          },
        ]}
      />
      {rejecting && (
        <Modal title="Reject request" onClose={() => setRejecting(null)}>
          <form
            className="space-y-4"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await act(rejecting, { action: "reject", note }, "Request rejected."))
                setRejecting(null);
            }}
          >
            <p className="text-sm text-muted-foreground">
              {rejecting.user_name} asked for {rejecting.equipment_name} × {rejecting.quantity},{" "}
              {dateRange(rejecting.start_date, rejecting.end_date)}.
            </p>
            <Input
              label="Reason (optional)"
              hint="The member will see this."
              maxLength={200}
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRejecting(null)}>
                Keep it
              </Button>
              <Button variant="destructive" isLoading={busy}>
                Reject request
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}
