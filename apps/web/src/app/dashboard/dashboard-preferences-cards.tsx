"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import type { ProblemSummary, ResumeStatus, ResumeSummaryDto } from "@codementor/shared";
import { DifficultyBadge, TopicTag } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { SparklesIcon } from "@/components/ui/icons";
import { apiFetch } from "@/lib/api/client";
import {
  experienceToDifficulty,
  mapTargetTopicsToProblemSlugs,
  usePracticePreferences,
} from "@/lib/use-practice-preferences";

export function DashboardGoalCard({ problems }: { problems: ProblemSummary[] }) {
  const { preferences } = usePracticePreferences();

  const recommended = useMemo(() => {
    const unsolved = problems.filter((p) => p.status !== "SOLVED");
    if (unsolved.length === 0) return null;

    const targetSlugs = mapTargetTopicsToProblemSlugs(preferences.targetTopics);
    const targetDiff = experienceToDifficulty(preferences.experienceLevel);

    const matchesTopic = (p: ProblemSummary) => p.topics.some((t) => targetSlugs.has(t.slug));

    return (
      unsolved.find((p) => matchesTopic(p) && p.difficulty === targetDiff) ??
      unsolved.find((p) => matchesTopic(p)) ??
      unsolved.find((p) => p.difficulty === targetDiff) ??
      unsolved[0] ??
      null
    );
  }, [problems, preferences.targetTopics, preferences.experienceLevel]);

  return (
    <Card className="grid gap-4 border-l-2 border-l-[#4F46E5] p-4 lg:grid-cols-12 lg:items-center">
      <div className="space-y-1.5 lg:col-span-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-accent">
            <SparklesIcon className="h-3.5 w-3.5" />
            Active Preparation Goal
          </span>
          <span className="rounded bg-muted px-2 py-0.5 text-[11px] font-medium text-fg-muted">
            {preferences.experienceLevel} &middot; {preferences.preferredLanguage}
          </span>
          <Link href="/settings" className="text-[11px] font-medium text-accent hover:underline">
            Edit in Settings
          </Link>
        </div>

        <p className="text-base font-semibold text-fg">{preferences.preparationGoal}</p>

        {preferences.targetTopics.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            {preferences.targetTopics.map((topic) => (
              <span
                key={topic}
                className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] font-medium text-indigo-700 dark:text-indigo-300"
              >
                {topic}
              </span>
            ))}
          </div>
        ) : null}
      </div>

      <div className="flex flex-col justify-between gap-3 rounded-lg border border-border bg-muted/30 p-3.5 sm:flex-row sm:items-center lg:col-span-6">
        {recommended ? (
          <>
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-muted">
                Recommended Next Problem
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-semibold text-fg">{recommended.title}</span>
                <DifficultyBadge difficulty={recommended.difficulty} />
              </div>
              <div className="flex flex-wrap gap-1">
                {recommended.topics.slice(0, 3).map((t) => (
                  <TopicTag key={t.slug}>{t.name}</TopicTag>
                ))}
              </div>
            </div>
            <ButtonLink href={`/problems/${recommended.slug}`} className="shrink-0 text-xs">
              Solve Now →
            </ButtonLink>
          </>
        ) : (
          <div className="flex w-full items-center justify-between gap-2">
            <p className="text-xs font-medium text-fg">
              All available problems solved! Try a timed Mock OA.
            </p>
            <ButtonLink href="/assessments" className="shrink-0 text-xs">
              Start Mock OA →
            </ButtonLink>
          </div>
        )}
      </div>
    </Card>
  );
}

export function DashboardResumeCard({ initialResume }: { initialResume: ResumeStatus }) {
  const { data } = useQuery<{ resumes: ResumeSummaryDto[] }>({
    queryKey: ["resumes"],
    queryFn: () => apiFetch<{ resumes: ResumeSummaryDto[] }>("/resumes"),
  });

  const latest = data ? (data.resumes[0] ?? null) : null;
  const hasResume = data ? latest !== null : initialResume.hasResume;
  const fileName = data ? latest?.fileName : initialResume.latest?.fileName;
  const skillsCount = data
    ? (latest?.skills.length ?? 0)
    : (initialResume.latest?.skillsCount ?? 0);
  const projectsCount = data
    ? (latest?.projectsCount ?? 0)
    : (initialResume.latest?.projectsCount ?? 0);

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-fg-muted">
          Resume Profile
        </h3>
        <span
          className={`rounded px-2 py-0.5 text-[11px] font-medium ${
            hasResume
              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300"
              : "bg-muted text-fg-muted"
          }`}
        >
          {hasResume ? "Uploaded" : "Not uploaded"}
        </span>
      </div>

      {hasResume && fileName ? (
        <div className="space-y-2.5">
          <p className="truncate text-sm font-medium text-fg">{fileName}</p>
          <p className="text-xs text-fg-muted">
            {skillsCount} skills · {projectsCount} projects
          </p>
          <div className="flex flex-col gap-2">
            <ButtonLink href="/interviews/new?tab=resume" className="w-full justify-center text-xs">
              Start Resume Interview
            </ButtonLink>
            <Link
              href="/settings"
              className="text-center text-[11px] font-medium text-accent hover:underline"
            >
              Manage resume in Settings
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-2.5">
          <p className="text-xs text-fg-muted">
            Upload a PDF or DOCX resume for personalized mock interviews.
          </p>
          <ButtonLink
            href="/settings"
            variant="secondary"
            className="w-full justify-center text-xs"
          >
            Upload Resume in Settings
          </ButtonLink>
        </div>
      )}
    </Card>
  );
}
