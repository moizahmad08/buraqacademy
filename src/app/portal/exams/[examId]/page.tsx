import { requireActiveStudentPage } from "@/lib/rbac";
import { LiveCbtClient } from "@/components/cbt/live-cbt-client";

export default async function StudentExamPage({
  params,
}: {
  params: Promise<{ examId: string }>;
}) {
  await requireActiveStudentPage();
  const { examId } = await params;

  return <LiveCbtClient examId={examId} />;
}
