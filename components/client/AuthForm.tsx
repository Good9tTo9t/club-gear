"use client";

import { fieldClass } from "@/components/client/States";
import { Button } from "@/components/client/ui/button";
import { api, errorText, type User } from "@/lib/api";
import { useSession } from "@/lib/session";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";

export default function AuthForm({ mode }: { mode: "login" | "register" }) {
  const isLogin = mode === "login";
  const router = useRouter();
  const { setUser } = useSession();
  const nextParam = useSearchParams().get("next") ?? "";
  // Only follow links inside this site.
  const next = /^\/(?![/\\])/.test(nextParam) ? nextParam : "";
  const [form, setForm] = useState({ name: "", username: "", password: "" });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const send = async (path: string, body: unknown) => {
    setBusy(true);
    setError("");
    try {
      const { user } = await api<{ user: User }>(path, "POST", body);
      const target = next || (user.role === "officer" ? "/admin/" : "/");
      if (target.startsWith("/admin")) {
        window.location.href = target;
        return;
      }
      setUser(user);
      router.push(target);
    } catch (e) {
      setError(errorText(e));
      setBusy(false);
    }
  };

  const field = (key: keyof typeof form) => ({
    value: form[key],
    required: true,
    className: `${fieldClass} mt-1`,
    onChange: (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm({ ...form, [key]: e.target.value }),
  });

  return (
    <div className="mx-auto max-w-md px-4 py-12">
      <h1 className="text-3xl font-bold">{isLogin ? "Sign in" : "Create an account"}</h1>

      <section className="mt-6 rounded-xl bg-accent p-5">
        <h2 className="font-semibold">Just looking around?</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Use a shared demo account. No password needed.
        </p>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <Button disabled={busy} onClick={() => send("/auth/demo", { role: "member" })}>
            Demo member
          </Button>
          <Button
            variant="outline"
            disabled={busy}
            onClick={() => send("/auth/demo", { role: "officer" })}
          >
            Demo officer
          </Button>
        </div>
      </section>

      <form
        className="mt-8 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          send(isLogin ? "/auth/login" : "/auth/register", form);
        }}
      >
        {!isLogin && (
          <>
            <p className="text-sm text-muted-foreground">
              This is a class project and anyone can open the officer site with the demo account.
              Use a nickname, and a password you do not use anywhere else.
            </p>
            <label className="block text-sm font-medium">
              Display name
              <input {...field("name")} maxLength={40} autoComplete="nickname" />
            </label>
          </>
        )}
        <label className="block text-sm font-medium">
          Username
          <input
            {...field("username")}
            maxLength={20}
            autoComplete="username"
            autoCapitalize="none"
          />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input
            {...field("password")}
            type="password"
            minLength={isLogin ? undefined : 8}
            maxLength={100}
            autoComplete={isLogin ? "current-password" : "new-password"}
          />
          {!isLogin && (
            <span className="mt-1 block font-normal text-muted-foreground">
              At least 8 characters
            </span>
          )}
        </label>
        {error && (
          <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
            {error}
          </p>
        )}
        <Button size="lg" className="w-full" disabled={busy}>
          {isLogin ? "Sign in" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        {isLogin ? "No account yet?" : "Already have an account?"}{" "}
        <Link
          href={`${isLogin ? "/register/" : "/login/"}${next && `?next=${encodeURIComponent(next)}`}`}
          className="font-medium text-foreground underline underline-offset-4"
        >
          {isLogin ? "Sign up" : "Sign in"}
        </Link>
      </p>
    </div>
  );
}
