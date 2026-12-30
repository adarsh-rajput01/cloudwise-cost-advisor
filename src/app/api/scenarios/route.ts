import { NextResponse } from "next/server";
import { listScenarios, saveScenario } from "@/lib/storage";
import { workloadSchema } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const data = await listScenarios();
    return NextResponse.json(data, { status: 200 });
  } catch (err) {
    console.error("GET /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to load saved scenarios." },
      { status: 500 }
    );
  }
}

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

    const scenario = await saveScenario(parsed.data);
    return NextResponse.json(
      {
        id: scenario.id,
        url: `/scenario/${scenario.id}`,
        scenario,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/scenarios failed:", err);
    return NextResponse.json(
      { error: "Failed to save scenario." },
      { status: 500 }
    );
  }
}
