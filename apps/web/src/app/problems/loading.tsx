import { SkeletonTable } from "@/components/ui/skeleton";

export default function ProblemsLoading() {
  return (
    <div className="space-y-4">
      <SkeletonTable rows={8} columns={4} />
    </div>
  );
}
