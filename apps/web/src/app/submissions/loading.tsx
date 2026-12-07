import { SkeletonTable } from "@/components/ui/skeleton";

export default function SubmissionsLoading() {
  return <SkeletonTable rows={8} columns={6} />;
}
