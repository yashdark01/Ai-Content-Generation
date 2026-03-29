import { createServerClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(req: Request, context: RouteContext) {
  try {
    const { id } = await context.params;

    if (!id) {
      return Response.json({ error: "Missing id" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const supabase = createServerClient(cookieStore);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data, error } = await supabase
      .from("reports")
      .select("id, status, error_message")
      .eq("id", id)
      .eq("user_id", user.id)
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return Response.json({ error: "Report not found" }, { status: 404 });
      }
      throw error;
    }

    return Response.json({
      id: data.id,
      status: data.status,
      error: data.error_message,
    });
  } catch (error) {
    console.error("[API] Error fetching status:", error);
    return Response.json(
      {
        error: "Failed to fetch status",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
