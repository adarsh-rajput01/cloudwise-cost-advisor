import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const rollNo = process.env.ROLL_NO || "2300320100000";
  const commit =
    process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7) ||
    process.env.GIT_COMMIT?.slice(0, 7) ||
    "local";

  return NextResponse.json({
    roll_no: rollNo,
    problem: 2,
    commit,
    status: "ok",
    service: "CloudWise API",
    timestamp: new Date().toISOString(),
  });
}
