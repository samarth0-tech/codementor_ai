"use client";

import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import type { ProblemNoteDto } from "@codementor/shared";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { api } from "@/lib/api/client";

export function NotesPanel({ problemSlug }: { problemSlug: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  const noteQuery = useQuery({
    queryKey: ["problem-note", problemSlug],
    queryFn: async () =>
      (await api.get<{ note: ProblemNoteDto }>(`/practice/notes/${problemSlug}`)).note,
  });

  const content = draft ?? noteQuery.data?.content ?? "";

  const saveMutation = useMutation({
    mutationFn: async () =>
      (await api.put<{ note: ProblemNoteDto }>(`/practice/notes/${problemSlug}`, { content })).note,
    onSuccess: (saved) => {
      setDraft(saved.content);
      setSavedMsg("Notes saved.");
      setTimeout(() => setSavedMsg(null), 2500);
    },
  });

  return (
    <Card className="space-y-3 p-4">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Personal Notes</h3>
        <div className="flex items-center gap-2">
          {savedMsg && <span className="text-xs text-emerald-600">{savedMsg}</span>}
          <Button
            variant="secondary"
            disabled={saveMutation.isPending}
            onClick={() => saveMutation.mutate()}
          >
            {saveMutation.isPending ? "Saving..." : "Save Notes"}
          </Button>
        </div>
      </div>
      {noteQuery.isError && <Alert tone="error">Could not load your notes.</Alert>}
      <textarea
        rows={10}
        value={content}
        onChange={(e) => setDraft(e.target.value)}
        placeholder="Write your approach, key observations, edge cases, or complexity notes..."
        className="w-full rounded-lg border border-slate-300 bg-white p-3 text-sm dark:border-slate-600 dark:bg-slate-900"
      />
    </Card>
  );
}
