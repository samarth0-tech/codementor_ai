"use client";

import { useEffect } from "react";
import { ErrorState } from "@/components/ui/states";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Log only minimal diagnostic info in dev; never render raw stack traces to users
    if (process.env.NODE_ENV === "development") {
      console.error("Route error boundary:", error.message);
    }
  }, [error]);

  return (
    <div className="mx-auto max-w-lg py-12">
      <ErrorState
        title="Unable to load this page"
        message="A temporary issue occurred while rendering this view. Your saved drafts are safe."
        onRetry={reset}
      />
    </div>
  );
}
