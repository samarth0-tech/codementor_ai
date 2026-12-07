"use client";

import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { useToast } from "@/components/toast-provider";

const GOOGLE_CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || "";

interface GoogleAuthButtonProps {
  callbackUrl?: string;
}

export function GoogleAuthButton({ callbackUrl }: GoogleAuthButtonProps) {
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  if (!GOOGLE_CLIENT_ID) {
    return null;
  }

  async function handleSuccess(response: CredentialResponse) {
    if (!response.credential) {
      setError("Google did not return an ID credential. Please try again.");
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          credential: response.credential,
          ...(callbackUrl ? { callbackUrl } : {}),
        }),
      });
      const payload = (await res.json().catch(() => null)) as {
        ok?: boolean;
        redirectTo?: string;
        error?: { code?: string; message?: string };
      } | null;

      if (!res.ok) {
        const message =
          payload?.error?.message ?? "Google sign-in could not be completed. Please try again.";
        setError(message);
        if (res.status === 429 || res.status >= 502) {
          showToast({
            tone: "warning",
            title: res.status === 429 ? "Rate limit reached" : "Server waking up",
            message,
          });
        }
        setSubmitting(false);
        return;
      }

      window.location.assign(payload?.redirectTo || "/dashboard");
    } catch {
      const message = "Could not reach the authentication server. Please try again.";
      setError(message);
      showToast({ tone: "warning", title: "Connection issue", message });
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      {error ? <Alert tone="error">{error}</Alert> : null}
      <div className="flex flex-col items-center justify-center">
        <div
          className={submitting ? "pointer-events-none opacity-60" : "w-full flex justify-center"}
        >
          <GoogleLogin
            onSuccess={(res) => {
              void handleSuccess(res);
            }}
            onError={() => {
              setError("Google sign-in popup was closed or failed. Please try again.");
            }}
            text="continue_with"
            shape="rectangular"
            size="large"
            width="360"
          />
        </div>
        {submitting ? (
          <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
            Signing in with Google...
          </p>
        ) : null}
      </div>

      <div className="relative flex items-center py-1">
        <div className="grow border-t border-slate-200 dark:border-slate-700" />
        <span className="mx-3 shrink text-xs font-medium uppercase tracking-wider text-slate-400 dark:text-slate-500">
          or continue with email
        </span>
        <div className="grow border-t border-slate-200 dark:border-slate-700" />
      </div>
    </div>
  );
}
