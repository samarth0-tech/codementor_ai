import type { Metadata } from "next";
import { Card } from "@/components/ui/card";
import { NewInterviewForm } from "./new-interview-form";

export const metadata: Metadata = { title: "New interview" };

type SearchParams = Promise<{ topic?: string | string[] }>;

export default async function NewInterviewPage({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const initialTopic = typeof sp.topic === "string" ? sp.topic : undefined;

  return (
    <div className="mx-auto max-w-xl space-y-4">
      <h1 className="text-2xl font-bold">Start an AI MCQ Interview</h1>
      <Card>
        <NewInterviewForm initialTopic={initialTopic} />
      </Card>
    </div>
  );
}
