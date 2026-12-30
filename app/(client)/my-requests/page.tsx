"use client";

import EquipmentImage from "@/components/client/EquipmentImage";
import { Message, SignInPrompt } from "@/components/client/States";
import { ReportBadge, RequestBadge } from "@/components/client/StatusBadge";
import { Button } from "@/components/client/ui/button";
import { api, errorText, type LoanRequest, type Report } from "@/lib/api";
import { dateRange, shortDate, today } from "@/lib/dates";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

export default function MyRequestsPage() {
  const { user, loading } = useSession();
  const [data, setData] = useState<{ requests: LoanRequest[]; reports: Report[] } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(0);

  const load = useCallback(
    () =>
      api<{ requests: LoanRequest[]; reports: Report[] }>("/mine")
        .then(setData)
        .catch((e) => setError(errorText(e))),
    [],
  );

  useEffect(() => {
    if (user) load();
  }, [user, load]);

  if (!loading && !user)
    return <SignInPrompt next="/my-requests/" reason="Your requests are linked to your account." />;
  if (error) return <Message title="Your requests could not be loaded">{error}</Message>;
  if (!data)
    return <div className="mx-auto my-10 h-80 max-w-4xl rounded-xl bg-gray-100 animate-pulse" />;

  const cancel = async (id: number) => {
    setBusy(id);
    try {
      await api(`/requests/${id}/cancel`, "POST", {});
      toast.success("Request cancelled.");
    } catch (e) {
      toast.error(errorText(e));
    }
    await load();
    setBusy(0);
  };

  const isActive = (r: LoanRequest) => r.status === "pending" || r.status === "approved";
  const groups = [
    { title: "Current", items: data.requests.filter(isActive) },
    { title: "Past", items: data.requests.filter((r) => !isActive(r)) },
  ];

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-10 space-y-12">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-bold">My requests</h1>
        <Button variant="outline" asChild>
          <Link href="/">Browse equipment</Link>
        </Button>
      </div>

      {data.requests.length === 0 && (
        <Message title="No requests yet">
          Find something in the equipment list and send your first request.
        </Message>
      )}

      {groups.map(
        ({ title, items }) =>
          items.length > 0 && (
            <section key={title}>
              <h2 className="text-lg font-semibold mb-3">{title}</h2>
              <ul className="divide-y divide-border rounded-xl border border-border">
                {items.map((r) => (
                  <li key={r.id} className="flex flex-wrap items-center gap-4 p-4">
                    <EquipmentImage
                      src={r.image_url}
                      alt=""
                      category={r.category}
                      className="h-16 w-16 shrink-0 rounded-lg"
                    />
                    <div className="min-w-48 flex-1">
                      <p className="font-medium">
                        {r.equipment_name} × {r.quantity}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        {dateRange(r.start_date, r.end_date)} · {r.purpose}
                      </p>
                      {r.overdue ? (
                        <p className="text-sm text-red-700">
                          This was due on {shortDate(r.end_date)}. Please return it.
                        </p>
                      ) : null}
                      {r.decision_note && (
                        <p className="text-sm">Officer&apos;s note: {r.decision_note}</p>
                      )}
                    </div>
                    <RequestBadge request={r} />
                    {(r.status === "pending" ||
                      (r.status === "approved" && r.start_date > today())) && (
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy === r.id}
                        onClick={() => cancel(r.id)}
                      >
                        Cancel
                      </Button>
                    )}
                    {r.status === "approved" && r.start_date <= today() && (
                      <Button variant="outline" size="sm" asChild>
                        <Link href={`/report/?id=${r.equipment_id}`}>Report a problem</Link>
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ),
      )}

      {data.reports.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3">Problems I reported</h2>
          <ul className="divide-y divide-border rounded-xl border border-border">
            {data.reports.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center gap-4 p-4">
                <div className="min-w-48 flex-1">
                  <p className="font-medium">{r.equipment_name}</p>
                  <p className="text-sm text-muted-foreground break-words">{r.description}</p>
                  {r.resolution_note && (
                    <p className="text-sm">Officer&apos;s note: {r.resolution_note}</p>
                  )}
                </div>
                <ReportBadge status={r.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
