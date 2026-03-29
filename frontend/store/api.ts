import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { consumeSseFromResponse } from "@/lib/sse";
import type { JobStatus, Report, SseFrame } from "@/lib/schemas";
import {
  exportJobResponseSchema,
  jobStatusSchema,
  loginResponseSchema,
  reportSchema,
} from "@/lib/schemas";

type AuthStateShape = { auth?: { token?: string | null } };

const baseQuery = fetchBaseQuery({
  baseUrl: "/",
  prepareHeaders: (headers, { getState }) => {
    const token = (getState() as AuthStateShape).auth?.token;
    if (token) headers.set("authorization", `Bearer ${token}`);
    return headers;
  },
});

export type StreamGenerationState = {
  tokens: string;
  done: boolean;
  error?: string;
};

export type GenerateStreamArgs = {
  prompt: string;
  model: string;
  thread_id: string;
  /** Bust cache when re-running the same prompt */
  streamKey: string;
};

export const api = createApi({
  reducerPath: "api",
  baseQuery,
  tagTypes: ["Report", "Models"],
  endpoints: (build) => ({
    login: build.mutation<
      { access_token: string },
      { email: string; password: string }
    >({
      query: (body) => ({
        url: "api/auth/login",
        method: "POST",
        body,
      }),
      transformResponse: (raw: unknown) => {
        const parsed = loginResponseSchema.safeParse(raw);
        if (parsed.success) return { access_token: parsed.data.access_token };
        const alt = raw as { access_token?: string; token?: string };
        if (typeof alt?.access_token === "string")
          return { access_token: alt.access_token };
        if (typeof alt?.token === "string") return { access_token: alt.token };
        throw new Error("Invalid login response");
      },
    }),

    listReports: build.query<Report[], void>({
      query: () => "api/reports",
      transformResponse: (raw: unknown) => {
        if (!Array.isArray(raw)) return [];
        return raw
          .map((r) => reportSchema.safeParse(r))
          .filter((x) => x.success)
          .map((x) => x.data);
      },
      providesTags: (res) =>
        res
          ? [
              ...res.map((r) => ({ type: "Report" as const, id: r.id })),
              "Report",
            ]
          : ["Report"],
    }),

    getReport: build.query<Report, string>({
      query: (id) => `api/reports/${id}`,
      transformResponse: (raw: unknown) => {
        const parsed = reportSchema.safeParse(raw);
        if (!parsed.success) throw new Error("Invalid report");
        return parsed.data;
      },
      providesTags: (_r, _e, id) => [{ type: "Report", id }],
    }),

    deleteReport: build.mutation<void, string>({
      query: (id) => ({
        url: `api/reports/${id}`,
        method: "DELETE",
      }),
      invalidatesTags: (_r, _e, id) => [{ type: "Report", id }, "Report"],
    }),

    listModels: build.query<{ id: string; label: string }[], void>({
      query: () => "api/models",
      transformResponse: (raw: unknown) => {
        if (!Array.isArray(raw)) return [];
        return raw
          .filter(
            (x): x is { id: string; label: string } =>
              typeof x === "object" &&
              x !== null &&
              "id" in x &&
              "label" in x &&
              typeof (x as { id: unknown }).id === "string" &&
              typeof (x as { label: unknown }).label === "string",
          )
          .map((x) => ({ id: x.id, label: x.label }));
      },
      providesTags: ["Models"],
    }),

    streamGeneration: build.query<StreamGenerationState, GenerateStreamArgs>({
      queryFn: () => ({
        data: { tokens: "", done: false },
      }),
      async onCacheEntryAdded(
        arg,
        { updateCachedData, cacheEntryRemoved, getState },
      ) {
        const ctrl = new AbortController();
        const token = (getState() as AuthStateShape).auth?.token;
        const run = async () => {
          const headers: Record<string, string> = {
            "Content-Type": "application/json",
          };
          if (token) headers.authorization = `Bearer ${token}`;
          const res = await fetch("/api/generate", {
            method: "POST",
            headers,
            body: JSON.stringify({
              prompt: arg.prompt,
              model: arg.model,
              thread_id: arg.thread_id,
            }),
            signal: ctrl.signal,
          });
          if (!res.ok) {
            const text = await res.text().catch(() => res.statusText);
            updateCachedData((draft) => {
              draft.error = text || `HTTP ${res.status}`;
              draft.done = true;
            });
            return;
          }
          await consumeSseFromResponse(
            res,
            (frame: SseFrame) => {
              updateCachedData((draft) => {
                if (typeof frame.token === "string")
                  draft.tokens += frame.token;
                if (frame.done === true) draft.done = true;
                if (typeof frame.error === "string") {
                  draft.error = frame.error;
                  draft.done = true;
                }
              });
            },
            ctrl.signal,
          );
          updateCachedData((draft) => {
            if (!draft.done) draft.done = true;
          });
        };

        void run().catch(() => {
          updateCachedData((draft) => {
            draft.error = draft.error ?? "Stream aborted";
            draft.done = true;
          });
        });

        await cacheEntryRemoved;
        ctrl.abort();
      },
      keepUnusedDataFor: 0,
    }),

    exportReport: build.mutation<
      { job_id: string },
      { report_id: string; format: "pdf" | "docx" | "csv" }
    >({
      query: (body) => ({
        url: "api/export",
        method: "POST",
        body,
      }),
      transformResponse: (raw: unknown) => {
        const parsed = exportJobResponseSchema.safeParse(raw);
        if (!parsed.success) throw new Error("Invalid export response");
        return parsed.data;
      },
    }),

    exportJobStatus: build.query<JobStatus, string>({
      query: (jobId) => `api/status/${jobId}`,
      transformResponse: (raw: unknown) => {
        const parsed = jobStatusSchema.safeParse(raw);
        if (!parsed.success) {
          return {
            status: "failed" as const,
            error: "Invalid status payload",
          };
        }
        return parsed.data;
      },
    }),
  }),
});

export const {
  useLoginMutation,
  useListReportsQuery,
  useGetReportQuery,
  useDeleteReportMutation,
  useListModelsQuery,
  useStreamGenerationQuery,
  useExportReportMutation,
  useExportJobStatusQuery,
} = api;
