"use client";

import { fieldClass, SignInPrompt } from "@/components/client/States";
import { Button } from "@/components/client/ui/button";
import { api, errorText, type Equipment } from "@/lib/api";
import { useSession } from "@/lib/session";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export default function ReportPage() {
  const { user, loading } = useSession();
  const router = useRouter();
  const idParam = useSearchParams().get("id") ?? "";
  const [equipment, setEquipment] = useState<Equipment[]>([]);
  const [selected, setSelected] = useState(idParam);
  const [description, setDescription] = useState("");
  const [sending, setSending] = useState(false);

  useEffect(() => {
    api<{ equipment: Equipment[] }>("/equipment")
      .then((data) => setEquipment(data.equipment))
      .catch((e) => toast.error(errorText(e)));
  }, []);

  if (!loading && !user)
    return (
      <SignInPrompt
        next={`/report/${idParam && `?id=${idParam}`}`}
        reason="We need to know who to ask about the problem."
      />
    );

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    try {
      await api("/reports", "POST", { equipment_id: Number(selected), description });
      toast.success("Report sent. Thanks for telling us.");
      router.push("/my-requests/");
    } catch (e) {
      toast.error(errorText(e));
      setSending(false);
    }
  };

  return (
    <div className="mx-auto max-w-xl px-4 sm:px-6 py-10">
      <h1 className="text-3xl font-bold">Report a problem</h1>
      <p className="mt-2 text-muted-foreground">
        Tell the officers what is broken or missing. You can follow the repair in My requests.
      </p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        <label className="block text-sm font-medium">
          Equipment
          <select
            required
            value={equipment.length ? selected : ""}
            onChange={(e) => setSelected(e.target.value)}
            className={`${fieldClass} mt-1`}
          >
            <option value="" disabled>
              Choose equipment
            </option>
            {equipment.map((e) => (
              <option key={e.id} value={e.id}>
                {e.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-sm font-medium">
          What is wrong?
          <textarea
            required
            maxLength={500}
            rows={5}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Example: One tripod leg does not lock."
            className={`${fieldClass} mt-1`}
          />
        </label>
        <Button size="lg" className="w-full" disabled={sending || loading}>
          {sending ? "Sending..." : "Send report"}
        </Button>
      </form>
    </div>
  );
}
