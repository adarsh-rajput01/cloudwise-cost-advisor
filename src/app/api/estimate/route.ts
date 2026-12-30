import { NextResponse } from "next/server";
import { estimateWorkload } from "@/lib/calculator";
import { workloadSchema } from "@/lib/validation";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = workloadSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Invalid workload payload",
          details: parsed.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const result = estimateWorkload(parsed.data);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON matching the workload schema." },
      { status: 400 }
    );
  }
}
