import { exportRequestSchema } from "@/lib/schemas";
import { createServerClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export async function POST(req: Request) {
  try {
    const raw = await req.json().catch(() => null);
    const parsed = exportRequestSchema.safeParse(raw);

    if (!parsed.success) {
      return Response.json(
        { error: "Invalid body", details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { report_id, format } = parsed.data;

    // Get the report from Supabase
    const { data: report, error: fetchError } = await supabase
      .from("reports")
      .select("*")
      .eq("id", report_id)
      .eq("user_id", user.id)
      .single();

    if (fetchError || !report) {
      return Response.json({ error: "Report not found" }, { status: 404 });
    }

    // For now, we'll create a simple export
    // In a production app, you'd use libraries like pptx, docx, or csv
    let content: string | ArrayBuffer;
    let contentType: string;
    let filename: string;

    const timestamp = new Date().toISOString().split("T")[0];
    filename = `report-${report.id.slice(0, 8)}-${timestamp}`;

    if (format === "pdf") {
      // For PDF, we'd need a library like jsPDF
      // For now, return a placeholder
      contentType = "application/pdf";
      content = Buffer.from(
        "PDF export would be generated here with jsPDF library"
      );
      filename += ".pdf";
    } else if (format === "docx") {
      // For DOCX, we'd need a library like docx
      contentType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      content = Buffer.from(
        "DOCX export would be generated here with docx library"
      );
      filename += ".docx";
    } else if (format === "csv") {
      contentType = "text/csv";
      content = `"Title","Content","Model Used","Created At"\n"${report.title}","${report.content.replace(/"/g, '""')}","${report.model_used}","${report.created_at}"`;
      filename += ".csv";
    } else {
      return Response.json(
        { error: "Unsupported format" },
        { status: 400 }
      );
    }

    return new Response(content, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });
  } catch (error) {
    console.error("[API] Error in export:", error);
    return Response.json(
      {
        error: "Failed to export report",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
