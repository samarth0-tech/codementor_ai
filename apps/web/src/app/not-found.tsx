import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CodeIcon, HomeIcon } from "@/components/ui/icons";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-md py-16">
      <Card className="space-y-4 text-center">
        <p className="font-mono text-xs font-semibold uppercase tracking-widest text-accent">
          404 — Not Found
        </p>
        <h1 className="text-xl font-semibold text-fg">Page not found</h1>
        <p className="text-sm text-fg-muted">
          The page or problem you requested could not be found or may have been moved.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <ButtonLink href="/dashboard">
            <HomeIcon className="h-4 w-4" />
            Return Home
          </ButtonLink>
          <ButtonLink href="/problems" variant="secondary">
            <CodeIcon className="h-4 w-4" />
            Browse Problems
          </ButtonLink>
        </div>
        <p className="pt-2 text-xs text-fg-muted">
          Tip: Press{" "}
          <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
            Ctrl + K
          </kbd>{" "}
          to search problems.
        </p>
      </Card>
    </div>
  );
}
