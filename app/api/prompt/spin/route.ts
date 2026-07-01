import { NextRequest, NextResponse } from "next/server";
import { spinPrompt } from "@/lib/prompts";

// GET /api/prompt/spin?niche=tech&format=hot-take&lang=hinglish
export async function GET(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  const prompt = spinPrompt({
    niche: sp.get("niche") ?? undefined,
    format: sp.get("format") ?? undefined,
    lang: sp.get("lang") ?? undefined,
  });
  // Phase 2: increment prompts.spin_count in Postgres here.
  return NextResponse.json({ prompt });
}
