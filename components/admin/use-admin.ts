"use client";

import { api, errorText } from "@/lib/api";
import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

/** Loads a list and gives back `run`, which performs a change and then reloads the list. */
export function useAdminData<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      api<T>(path)
        .then(setData)
        .catch((e) => {
          toast.error(errorText(e));
        }),
    [path],
  );

  useEffect(() => {
    load();
  }, [load]);

  const run = async (path: string, method: string, body: unknown, done: string) => {
    setBusy(true);
    let ok = true;
    try {
      await api(path, method, body);
      toast.success(done);
    } catch (e) {
      ok = false;
      toast.error(errorText(e));
    }
    await load();
    setBusy(false);
    return ok;
  };

  return { data, busy, run, load };
}
