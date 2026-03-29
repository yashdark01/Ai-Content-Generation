"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Skeleton } from "@/components/ui/skeleton";

type Props = {
  text: string;
  loading?: boolean;
  error?: string;
  done?: boolean;
};

/** Renders streamed text; for very long output the scroll area keeps layout stable. */
export function StreamingOutput({ text, loading, error, done }: Props) {
  return (
    <Card className="min-h-[200px]">
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Output</CardTitle>
        {loading && !text && <Skeleton className="h-4 w-3/4" />}
        {error && (
          <p className="text-destructive text-sm" role="alert">
            {error}
          </p>
        )}
        {done && !error && (
          <p className="text-muted-foreground text-xs">Stream finished</p>
        )}
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[min(420px,50vh)] w-full rounded-md border p-3">
          <pre className="font-mono text-sm whitespace-pre-wrap break-words">
            {text || (loading ? "Waiting for tokens…" : "—")}
          </pre>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
