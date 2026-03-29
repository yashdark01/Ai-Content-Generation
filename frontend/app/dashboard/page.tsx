"use client";

import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ReportsTable } from "@/components/reports-table";
import { useListReportsQuery } from "@/store/api";

export default function DashboardPage() {
  const router = useRouter();
  const {
    data: reports = [],
    isLoading,
    isError,
    error,
  } = useListReportsQuery();

  function createReport() {
    router.push(`/dashboard/${crypto.randomUUID()}`);
  }

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Reports</h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Open a report to generate content with Gemini and export to PDF,
            DOCX, or CSV.
          </p>
        </div>
        <Button type="button" onClick={createReport}>
          <Plus className="mr-2 h-4 w-4" />
          New report
        </Button>
      </div>
      {isError && (
        <p className="text-destructive text-sm" role="alert">
          Could not load reports. Is the API running?{" "}
          {error && "data" in error ? String(error.data) : ""}
        </p>
      )}
      <ReportsTable reports={reports} isLoading={isLoading} />
    </div>
  );
}
