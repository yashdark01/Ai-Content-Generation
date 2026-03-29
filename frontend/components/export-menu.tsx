"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useExportJobStatusQuery, useExportReportMutation } from "@/store/api";
import { cn } from "@/lib/utils";

type Format = "pdf" | "docx" | "csv";

type Props = {
  reportId: string;
  disabled?: boolean;
};

function isTerminalStatus(status: string | undefined) {
  if (!status) return false;
  return ["complete", "completed", "failed"].includes(status);
}

export function ExportMenu({ reportId, disabled }: Props) {
  const [jobId, setJobId] = useState<string | null>(null);
  const [pollDone, setPollDone] = useState(false);
  const [exportMutation, { isLoading: exporting }] = useExportReportMutation();

  useEffect(() => {
    setPollDone(false);
  }, [jobId]);

  const { data: job } = useExportJobStatusQuery(jobId!, {
    skip: !jobId || pollDone,
    pollingInterval: 2000,
  });

  useEffect(() => {
    if (job && isTerminalStatus(job.status)) {
      setPollDone(true);
    }
  }, [job]);

  async function runExport(format: Format) {
    const res = await exportMutation({ report_id: reportId, format }).unwrap();
    setJobId(res.job_id);
  }

  const downloadUrl = job?.download_url;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            buttonVariants({ variant: "secondary" }),
            "data-[state=open]:bg-secondary",
          )}
          disabled={disabled || exporting}
        >
          <Download className="mr-2 h-4 w-4" />
          Export
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onClick={() => void runExport("pdf")}>
            PDF
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void runExport("docx")}>
            DOCX
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => void runExport("csv")}>
            CSV
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {jobId && job && (
        <span className="text-muted-foreground text-sm">
          Job {jobId.slice(0, 8)}… — {job.status}
        </span>
      )}
      {downloadUrl && (
        <a
          href={downloadUrl}
          target="_blank"
          rel="noreferrer"
          className={cn(buttonVariants({ variant: "link" }), "px-0")}
        >
          Download file
        </a>
      )}
    </div>
  );
}
