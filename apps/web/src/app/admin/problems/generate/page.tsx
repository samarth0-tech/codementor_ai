import type { Metadata } from "next";
import type { PatternSummaryDto } from "@codementor/shared";
import { ButtonLink } from "@/components/ui/button";
import { serverGet } from "@/lib/server/api";
import { GeneratorClient } from "./generator-client";

export const metadata: Metadata = { title: "Generate Problems with AI - Admin" };

export default async function AdminGenerateProblemsPage() {
  const { patterns } = await serverGet<{ patterns: PatternSummaryDto[] }>("/patterns");

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
            Generate Problems with AI
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Generate original DSA problems, validate reference solutions, review test suites, and
            approve before publishing.
          </p>
        </div>
        <ButtonLink href="/admin/problems" variant="secondary">
          ← Problem Bank
        </ButtonLink>
      </div>

      <GeneratorClient patterns={patterns} />
    </div>
  );
}
