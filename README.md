# yap. — daily speaking reps for creators (Phase 1 + 2 + 3)

Spin a niche prompt → record 60s → transcript with fillers/pauses highlighted (English, Hindi, Hinglish) → hook/retention/delivery scores + rewritten hooks from an AI editor.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

**Works with zero API keys** — mock mode returns a sample transcript + feedback so you can test the full loop (mic → results screen) immediately. A yellow "demo mode" banner shows when mocked.

## Go live with real AI

```bash
cp .env.example .env.local
```

| Key | Get from | Enables |
|---|---|---|
| `SARVAM_API_KEY` | dashboard.sarvam.ai | Hindi/Hinglish transcription (Saarika, code-mix aware) |
| `OPENAI_API_KEY` | platform.openai.com | Whisper fallback transcription |
| `ANTHROPIC_API_KEY` | console.anthropic.com | Real feedback (scores, drop-offs, hook rewrites) |

Priority: Sarvam → Whisper → mock. Set at least `ANTHROPIC_API_KEY` + one STT key.

⚠️ Verify the Sarvam request shape in `lib/transcribe.ts` against docs.sarvam.ai before launch — API versions change.

## What's where

```
app/page.tsx               main flow: setup → spin → record → results
app/dashboard/page.tsx     streak, 14-day calendar, score trends, crutch words, history
app/bank/page.tsx          Content Bank: all generated assets, filter by niche
app/api/repurpose          transcript → clean script, titles, caption, hashtags, thread
components/Repurpose.tsx   "Turn into content" panel on the results screen
lib/repurpose.ts           the repurposing prompt (voice-preserving, Hinglish-aware)
app/api/prompt/spin        random prompt endpoint (niche/format/lang filters)
app/api/take               audio → STT → filler analysis → Claude feedback
components/Recorder.tsx    MediaRecorder, 60s ring, 45s minimum gate, level meter
components/Results.tsx     scores, highlighted transcript, drop-offs, hook rewrites
components/TrendChart.tsx  dependency-free SVG score-trend chart
lib/prompts.ts             seed bank (EN + Hinglish, 6 niches × 5 formats)
lib/fillers.ts             filler dictionaries (EN + Hinglish) + pause detection
lib/transcribe.ts          Sarvam → Whisper → mock pipeline
lib/feedback.ts            the editor rubric (the moat — iterate here)
lib/streak.ts              IST-midnight day keys + streak math (shared with Phase 4)
lib/store.ts               local-first take store (swap for Supabase later)
supabase.sql               full schema + RLS for when you add accounts
```

## Phase 2 notes

- Takes persist in the browser (localStorage) — zero setup, single device.
- A day counts toward your streak if a take is ≥45s before midnight IST.
- When ready for real accounts: create a Supabase project, run `supabase.sql`
  in the SQL Editor, then replace `lib/store.ts` internals with Supabase
  queries (shapes match 1:1). Streak validation then moves server-side.

## Privacy stance (already implemented)

Audio is processed in memory and discarded — only transcript + scores would be stored (Phase 2). Say this loudly in the product; it's a selling point.

## Phase 3 notes

- After any completed take, "Turn into content" generates a tightened
  re-recordable script, 3 titles, a caption + hashtags, and a thread — in the
  same language mix you spoke (Hinglish stays Hinglish).
- Everything lands in the Content Bank (`/bank`), filterable by niche, one
  pack per take (regenerating replaces it).
- Generation is on-demand (a button, not automatic) so you only pay the LLM
  cost when the take is worth repurposing. In Phase 4 this button becomes the
  paywall trigger.

## Next (from the roadmap)

- **Phase 2.5**: Supabase auth — run `supabase.sql`, swap `lib/store.ts` internals
- **Phase 4**: Razorpay — Subscriptions for Practice plan, Orders for challenges, Refunds API for streak money-back; gate `/api/repurpose` behind plan check
