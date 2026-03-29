"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { ChatInput } from "@/components/chat-input";
import { ExportMenu } from "@/components/export-menu";
import { ModelSelector } from "@/components/model-selector";
import { StreamingOutput } from "@/components/streaming-output";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { GenerateStreamArgs } from "@/store/api";
import { useGetReportQuery, useStreamGenerationQuery } from "@/store/api";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { setThreadId } from "@/store/slices/uiSlice";

export default function ReportDetailPage() {
  const params = useParams();
  const id = typeof params.id === "string" ? params.id : "";
  const dispatch = useAppDispatch();
  const selectedModel = useAppSelector((s) => s.ui.selectedModel);

  const {
    data: report,
    isError,
    isLoading,
  } = useGetReportQuery(id, {
    skip: !id,
  });

  const [genArgs, setGenArgs] = useState<GenerateStreamArgs | null>(null);
  const { data: stream, isFetching } = useStreamGenerationQuery(genArgs!, {
    skip: !genArgs,
  });

  useEffect(() => {
    dispatch(setThreadId(id));
  }, [dispatch, id]);

  function onSubmit(prompt: string) {
    setGenArgs({
      prompt,
      model: selectedModel,
      thread_id: id,
      streamKey: crypto.randomUUID(),
    });
  }

  function resetStream() {
    setGenArgs(null);
  }

  const title = report?.title ?? (isLoading ? "Loading…" : "Untitled report");

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{title}</CardTitle>
          <CardDescription>
            Thread / report ID: <code className="text-xs">{id}</code>
          </CardDescription>
          {isError && (
            <p className="text-destructive text-sm">
              Report metadata could not be loaded (backend may be offline). You
              can still try generating.
            </p>
          )}
        </CardHeader>
        <CardContent className="flex flex-col gap-6">
          <ModelSelector />
          <ChatInput
            onSubmit={onSubmit}
            disabled={!id || (isFetching && !stream?.done)}
          />
          {genArgs && (
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resetStream}
              >
                Clear stream
              </Button>
            </div>
          )}
          <StreamingOutput
            text={stream?.tokens ?? ""}
            loading={isFetching && !stream?.done}
            error={stream?.error}
            done={stream?.done}
          />
          <ExportMenu reportId={id} disabled={!id} />
        </CardContent>
      </Card>
    </div>
  );
}
