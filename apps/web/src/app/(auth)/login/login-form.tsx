"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/components/toast-provider";
import { loginAction, type FormState } from "../actions";
import { GoogleAuthButton } from "../google-auth-button";

const initial: FormState = {};

function ColdStartNote({ visible }: { visible: boolean }) {
  if (!visible) return null;
  return (
    <p className="text-center text-xs text-slate-500 dark:text-slate-400">
      Waking up free-tier server (~20–40s on first visit)...
    </p>
  );
}

export function LoginForm({ callbackUrl, notice }: { callbackUrl?: string; notice?: string }) {
  const [state, action, pending] = useActionState(loginAction, initial);
  const [demoPending, setDemoPending] = useState(false);
  const [demoError, setDemoError] = useState<string | null>(null);
  const [slowKind, setSlowKind] = useState<"signin" | "demo" | null>(null);
  const { showToast } = useToast();

  useEffect(() => {
    const active: "signin" | "demo" | null = pending ? "signin" : demoPending ? "demo" : null;
    if (!active) return;
    const timer = window.setTimeout(() => {
      setSlowKind(active);
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [pending, demoPending]);

  const showSignInSlowNote = pending && slowKind === "signin";
  const showDemoSlowNote = demoPending && slowKind === "demo";

  async function handleDemoLogin() {
    setDemoError(null);
    setSlowKind(null);
    setDemoPending(true);
    try {
      const res = await fetch("/api/auth/demo", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(callbackUrl ? { callbackUrl } : {}),
      });
      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        redirectTo?: string;
        error?: { message?: string };
      } | null;

      if (!res.ok) {
        const message = payload?.error?.message ?? "Demo sign-in failed. Please try again.";
        setDemoError(message);
        if (res.status === 429 || res.status >= 502) {
          showToast({
            tone: "warning",
            title: res.status === 429 ? "Rate limit reached" : "Server waking up",
            message,
          });
        }
        setDemoPending(false);
        return;
      }

      window.location.assign(payload?.redirectTo || "/dashboard");
    } catch {
      const message = "Could not reach the server. Please try again in a few seconds.";
      setDemoError(message);
      showToast({ tone: "warning", title: "Connection issue", message });
      setDemoPending(false);
    }
  }

  return (
    <div className="space-y-4">
      <GoogleAuthButton callbackUrl={callbackUrl} />

      <form action={action} onSubmit={() => setSlowKind(null)} className="space-y-4" noValidate>
        {notice ? <Alert tone="info">{notice}</Alert> : null}
        {state.error ? <Alert tone="error">{state.error}</Alert> : null}
        {demoError ? <Alert tone="error">{demoError}</Alert> : null}
        <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />
        <Input
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          required
          error={state.fieldErrors?.email}
        />
        <Input
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
        />
        <Button type="submit" className="w-full" disabled={pending || demoPending}>
          {pending ? "Signing in..." : "Sign in"}
        </Button>
        <ColdStartNote visible={showSignInSlowNote} />
      </form>

      <div className="space-y-2 border-t border-slate-200 pt-4 dark:border-slate-700">
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          disabled={pending || demoPending}
          onClick={() => {
            void handleDemoLogin();
          }}
        >
          {demoPending ? "Loading Demo Account..." : "Try Live Demo Account"}
        </Button>
        <ColdStartNote visible={showDemoSlowNote} />
        <p className="text-center text-xs text-slate-500 dark:text-slate-400">
          Instant access as Alex Rivera with solved problems, AI reviews, and mock OA scorecards.
        </p>
      </div>

      <p className="text-center text-sm text-slate-600 dark:text-slate-300">
        New here?{" "}
        <Link href="/register" className="font-medium text-indigo-600 hover:underline">
          Create an account
        </Link>
      </p>
    </div>
  );
}
