import { NextRequest, NextResponse } from "next/server";
import { transcribe } from "@/lib/transcribe";
import { getFeedback } from "@/lib/feedback";
import type { Prompt, TakeResult } from "@/lib/types";

export const maxDuration = 60; // allow time for STT + LLM
export const runtime = "nodejs";

const MIN_COMPLETED_SEC = 45;

// POST /api/take  (multipart form)
//   audio: Blob (webm/opus)
//   prompt: JSON string of Prompt
//   durationSec: string
//   langPref: "en" | "hinglish" | "any"
//   platform: "reels" | "shorts" | "tiktok" | "podcast"
export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const audio = form.get("audio") as Blob | null;
    const promptRaw = form.get("prompt") as string | null;
    const durationSec = Number(form.get("durationSec") ?? 0);
    const langPref = (form.get("langPref") as string) ?? "any";
    const platform = (form.get("platform") as string) ?? "reels";

    if (!audio || !promptRaw) {
      return NextResponse.json({ error: "Missing audio or prompt" }, { status: 400 });
    }
    const prompt = JSON.parse(promptRaw) as Prompt;

    // 1. Transcribe (Sarvam -> Whisper -> mock) + filler/pause analysis
    const analysis = await transcribe(audio, durationSec, langPref);

    // 2. AI feedback (Claude, or mock without a key)
    const feedback = await getFeedback(analysis, prompt, durationSec, platform);

    // Privacy: audio blob is discarded here — never written to disk.
    // Phase 2: insert a `takes` row (transcript + scores, no audio) in Postgres.

    const result: TakeResult = {
      prompt,
      durationSec,
      completed: durationSec >= MIN_COMPLETED_SEC,
      analysis,
      feedback,
    };
    return NextResponse.json(result);
  } catch (e: any) {
    console.error(e);
    return NextResponse.json({ error: e.message ?? "Processing failed" }, { status: 500 });
  }
}
