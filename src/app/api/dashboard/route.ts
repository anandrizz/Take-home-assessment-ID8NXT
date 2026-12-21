import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDashboardData } from "@/lib/opspulse-analytics";

const querySchema = z.object({
  range: z.enum(["7d", "14d", "30d"]).default("30d"),
  service: z.string().min(1).max(80).default("all"),
});

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);

  const parsed = querySchema.safeParse({
    range: searchParams.get("range") ?? "30d",
    service: searchParams.get("service") ?? "all",
  });

  if (!parsed.success) {
    return NextResponse.json(
      {
        error: "Invalid query parameters",
        details: parsed.error.flatten().fieldErrors,
      },
      { status: 400 }
    );
  }

  try {
    const payload = await getDashboardData(parsed.data);
    return NextResponse.json(payload, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("[GET /api/dashboard] Failed to compute metrics:", err);
    return NextResponse.json(
      { error: "Failed to load operational metrics" },
      { status: 500 }
    );
  }
}
