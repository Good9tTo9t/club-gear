"use client";

import { DataTable } from "@/components/admin/data-table";
import { PageHeader } from "@/components/admin/layout/page-header";
import { Modal } from "@/components/admin/modal";
import { Badge } from "@/components/admin/ui/badge";
import { Button } from "@/components/admin/ui/button";
import { Card } from "@/components/admin/ui/card";
import { GradientCard } from "@/components/admin/ui/gradient-card";
import { Input } from "@/components/admin/ui/input";
import { Select } from "@/components/admin/ui/select";
import { Textarea } from "@/components/admin/ui/textarea";
import { useAdminData } from "@/components/admin/use-admin";
import type { Equipment } from "@/lib/api";
import { CATEGORIES, categoryVisual } from "@/lib/categories";
import { cn } from "@/lib/utils";
import { AlertTriangle, Boxes, Package, Pencil, Plus, Search, Trash2, Wrench } from "lucide-react";
import { useState } from "react";

const blank = {
  id: 0,
  name: "",
  category: CATEGORIES[0],
  description: "",
  location: "",
  image_url: "",
  quantity: 1,
};
type Draft = typeof blank;

type Level = "ok" | "low" | "out";
const level = (e: Equipment): Level =>
  e.available === 0 ? "out" : e.available <= e.quantity * 0.25 ? "low" : "ok";
const levels = {
  ok: { label: "Available", badge: "success", bar: "bg-success" },
  low: { label: "Running low", badge: "warning", bar: "bg-warning" },
  out: { label: "None left", badge: "destructive", bar: "bg-destructive" },
} as const;

const iconButton =
  "flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors";

export default function EquipmentAdminPage() {
  const { data, busy, run } = useAdminData<{ equipment: Equipment[] }>("/equipment");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [status, setStatus] = useState("");
  const [draft, setDraft] = useState<Draft | null>(null);
  const [removing, setRemoving] = useState<Equipment | null>(null);

  const all = data?.equipment;
  const q = query.trim().toLowerCase();
  const rows =
    all?.filter(
      (e) =>
        (!q || e.name.toLowerCase().includes(q)) &&
        (!category || e.category === category) &&
        (!status || level(e) === status),
    ) ?? null;
  const categories = [...new Set([...CATEGORIES, ...(all?.map((e) => e.category) ?? [])])];

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const { id, ...fields } = draft;
    const ok = id
      ? await run(`/admin/equipment/${id}`, "PUT", fields, "Changes saved.")
      : await run("/admin/equipment", "POST", fields, "Equipment added.");
    if (ok) setDraft(null);
  };
  const set = (changes: Partial<Draft>) => setDraft((d) => d && { ...d, ...changes });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Equipment"
        description="Everything the club owns, with today's availability."
        actions={
          <Button onClick={() => setDraft(blank)}>
            <Plus className="h-4 w-4" />
            Add equipment
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <GradientCard title="Equipment types" value={all?.length ?? "…"} icon={<Boxes className="h-4 w-4" />} />
        <GradientCard
          title="Units on loan"
          value={all?.reduce((n, e) => n + e.on_loan, 0) ?? "…"}
          icon={<Package className="h-4 w-4" />}
          variant="info"
        />
        <GradientCard
          title="Units in repair"
          value={all?.reduce((n, e) => n + e.in_repair, 0) ?? "…"}
          icon={<Wrench className="h-4 w-4" />}
          variant="warning"
        />
        <GradientCard
          title="Types with none left"
          value={all?.filter((e) => e.available === 0).length ?? "…"}
          icon={<AlertTriangle className="h-4 w-4" />}
          variant="danger"
        />
      </div>

      <Card>
        <div className="flex flex-col gap-3 p-5 md:flex-row md:items-center">
          <div className="md:w-64">
            <Input
              icon={<Search className="h-4 w-4" />}
              aria-label="Search equipment"
              placeholder="Search equipment"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <Select aria-label="Category" value={category} onChange={(e) => setCategory(e.target.value)}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </Select>
          <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All statuses</option>
            {Object.entries(levels).map(([id, l]) => (
              <option key={id} value={id}>
                {l.label}
              </option>
            ))}
          </Select>
        </div>

        <DataTable
          rows={rows}
          empty="No equipment found"
          columns={[
            {
              header: "Equipment",
              cell: (e) => {
                const { icon: Icon, gradient } = categoryVisual(e.category);
                return (
                  <div className="flex min-w-48 items-center gap-3">
                    <div
                      className={cn(
                        "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br text-white",
                        gradient,
                      )}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <p className="font-medium">{e.name}</p>
                      <p className="text-xs text-muted-foreground">{e.location}</p>
                    </div>
                  </div>
                );
              },
            },
            {
              header: "Category",
              cell: (e) => <Badge variant="secondary" className="whitespace-nowrap">{e.category}</Badge>,
            },
            {
              header: "Available today",
              cell: (e) => (
                <div className="flex items-center gap-2">
                  <span className="whitespace-nowrap font-medium tabular-nums">
                    {e.available} of {e.quantity}
                  </span>
                  <div className="h-1.5 w-16 overflow-hidden rounded-full bg-muted">
                    <div
                      className={cn("h-full rounded-full", levels[level(e)].bar)}
                      style={{ width: `${e.quantity ? (e.available / e.quantity) * 100 : 0}%` }}
                    />
                  </div>
                </div>
              ),
            },
            { header: "On loan", cell: (e) => e.on_loan },
            { header: "In repair", cell: (e) => e.in_repair },
            {
              header: "Status",
              cell: (e) => (
                <Badge variant={levels[level(e)].badge} className="whitespace-nowrap">
                  {levels[level(e)].label}
                </Badge>
              ),
            },
            {
              header: "Actions",
              right: true,
              cell: (e) => (
                <div className="flex justify-end gap-1">
                  <button
                    aria-label={`Edit ${e.name}`}
                    title="Edit"
                    className={cn(iconButton, "hover:bg-muted hover:text-foreground")}
                    onClick={() =>
                      setDraft({
                        id: e.id,
                        name: e.name,
                        category: e.category,
                        description: e.description,
                        location: e.location,
                        image_url: e.image_url,
                        quantity: e.quantity,
                      })
                    }
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    aria-label={`Remove ${e.name}`}
                    title="Remove"
                    className={cn(iconButton, "hover:bg-destructive/10 hover:text-destructive")}
                    onClick={() => setRemoving(e)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ),
            },
          ]}
        />
      </Card>

      {draft && (
        <Modal title={draft.id ? "Edit equipment" : "Add equipment"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-4">
            <Input
              label="Name"
              required
              maxLength={80}
              value={draft.name}
              onChange={(e) => set({ name: e.target.value })}
            />
            <div className="grid grid-cols-2 gap-4">
              <Select
                label="Category"
                value={draft.category}
                onChange={(e) => set({ category: e.target.value })}
              >
                {categories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </Select>
              <Input
                label="Quantity owned"
                type="number"
                required
                min={0}
                max={999}
                value={Number.isNaN(draft.quantity) ? "" : draft.quantity}
                onChange={(e) => set({ quantity: e.target.valueAsNumber })}
              />
            </div>
            <Input
              label="Pick-up location"
              maxLength={80}
              value={draft.location}
              onChange={(e) => set({ location: e.target.value })}
            />
            <Textarea
              label="Description"
              maxLength={500}
              value={draft.description}
              onChange={(e) => set({ description: e.target.value })}
            />
            <Input
              label="Photo link (optional)"
              type="url"
              pattern="https://.*"
              title="A link that starts with https://"
              maxLength={500}
              placeholder="https://"
              hint="Without a photo, members see the category icon."
              value={draft.image_url}
              onChange={(e) => set({ image_url: e.target.value })}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setDraft(null)}>
                Cancel
              </Button>
              <Button isLoading={busy}>{draft.id ? "Save changes" : "Add equipment"}</Button>
            </div>
          </form>
        </Modal>
      )}

      {removing && (
        <Modal title={`Remove ${removing.name}?`} onClose={() => setRemoving(null)}>
          <p className="text-sm text-muted-foreground">
            Members will no longer see it. Past loans stay in the records.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRemoving(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              isLoading={busy}
              onClick={async () => {
                await run(`/admin/equipment/${removing.id}`, "DELETE", undefined, "Equipment removed.");
                setRemoving(null);
              }}
            >
              Remove
            </Button>
          </div>
        </Modal>
      )}
    </div>
  );
}
