import { NextResponse } from "next/server";
import { deleteScenario, getScenarioById } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const scenario = await getScenarioById(id);
    if (!scenario) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }
    return NextResponse.json(scenario, { status: 200 });
  } catch (err) {
    console.error("GET /api/scenarios/[id] failed:", err);
    return NextResponse.json({ error: "Failed to load scenario" }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const deleted = await deleteScenario(id);
    if (!deleted) {
      return NextResponse.json({ error: "Scenario not found" }, { status: 404 });
    }
    return NextResponse.json({ ok: true, id }, { status: 200 });
  } catch (err) {
    console.error("DELETE /api/scenarios/[id] failed:", err);
    return NextResponse.json({ error: "Failed to delete scenario" }, { status: 500 });
  }
}
