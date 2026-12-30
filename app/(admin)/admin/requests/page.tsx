"use client";

import { PageHeader } from "@/components/admin/layout/page-header";
import { RequestsTable } from "@/components/admin/requests-table";
import { Tabs } from "@/components/admin/tabs";
import { Card } from "@/components/admin/ui/card";
import { Input } from "@/components/admin/ui/input";
import { useAdminData } from "@/components/admin/use-admin";
import type { LoanRequest } from "@/lib/api";
import { today } from "@/lib/dates";
import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

const filters = {
  pending: { label: "Pending", match: (r: LoanRequest) => r.status === "pending" },
  upcoming: {
    label: "Upcoming",
    match: (r: LoanRequest) => r.status === "approved" && r.start_date > today(),
  },
  loan: {
    label: "On loan",
    match: (r: LoanRequest) => r.status === "approved" && r.start_date <= today(),
  },
  overdue: { label: "Overdue", match: (r: LoanRequest) => !!r.overdue },
  all: { label: "All", match: () => true },
};
type FilterId = keyof typeof filters;

export default function RequestsPage() {
  const param = useSearchParams().get("status") ?? "";
  const [filter, setFilter] = useState<FilterId>(param in filters ? (param as FilterId) : "pending");
  const [query, setQuery] = useState("");
  const { data, busy, run } = useAdminData<{ requests: LoanRequest[] }>("/admin/requests");
  const requests = data?.requests ?? null;
  const q = query.trim().toLowerCase();

  const rows =
    requests?.filter(
      (r) =>
        filters[filter].match(r) &&
        (!q || `${r.equipment_name} ${r.user_name} ${r.username}`.toLowerCase().includes(q)),
    ) ?? null;

  return (
    <div className="space-y-6">
      <PageHeader title="Loan requests" description="Approve requests and check items back in." />
      <Card>
        <div className="flex flex-col gap-3 p-5 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            value={filter}
            onChange={setFilter}
            options={(Object.keys(filters) as FilterId[]).map((id) => ({
              id,
              label: filters[id].label,
              count: requests?.filter(filters[id].match).length,
            }))}
          />
          <div className="lg:w-64">
            <Input
              icon={<Search className="h-4 w-4" />}
              aria-label="Search requests"
              placeholder="Search member or equipment"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <RequestsTable rows={rows} empty="No requests here" busy={busy} run={run} />
      </Card>
    </div>
  );
}
