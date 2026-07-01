import { NextRequest, NextResponse } from "next/server";
import { repurpose } from "@/lib/repurpose";

export const maxDuration = 60;
export const runtime = "nodejs";

// POST /api/repurpose { transcript, promptText, niche, platform }
// Phase 4: check the user's plan here — repurposing is the paid feature.
export async function POST(req: NextRequest) {
  try {
    const { transcript, promptText, niche, platform } = await req.json();
    if (!transcript || !promptText) {
      return NextResponse.json({ error: "Missing transcript or prompt" }, { status: 400 });
    }
    const assets = await repurpose(
      transcript,
      promptText,
      niche ?? "general",
      platform ?? "reels"
    );
    return NextResponse.json({ assets });
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message ?? "Repurposing failed" }, { status: 500 });
  }
}
