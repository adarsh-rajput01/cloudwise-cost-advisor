import { NextResponse } from "next/server";
import { parseWorkloadFromText } from "@/lib/nlp-parser";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";

    if (!prompt || prompt.length < 4) {
      return NextResponse.json(
        { error: "Please enter a short plain-English workload description." },
        { status: 400 }
      );
    }

    const result = parseWorkloadFromText(prompt);
    return NextResponse.json(result, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }
}
