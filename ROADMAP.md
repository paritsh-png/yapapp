# Yap App for Creators — Build Roadmap (App Only, No Landing Page)

Daily speaking reps for content creators. Spin a niche prompt → record 60s → get transcript (English/Hindi/Hinglish), hook & retention feedback, and repurposed content. Razorpay for payments.

---

## Stack (decided upfront)

| Layer | Choice | Why |
|---|---|---|
| Frontend + API | Next.js 14 (App Router) on Vercel | One codebase, API routes for server logic |
| Auth + DB + Storage | Supabase | Free tier, Postgres, Google/email auth out of the box |
| Speech-to-text | Sarvam AI **Saarika** (primary) + OpenAI Whisper (fallback) | Saarika is built for Indian languages & Hinglish code-mixing; Whisper covers everything else |
| AI feedback | Claude API (claude-sonnet) | Structured JSON scoring, hook rewrites, repurposing |
| Payments | Razorpay (Orders + Subscriptions + Refunds APIs) | Your requirement; UPI/cards/netbanking for Indian users |
| Analytics | PostHog (free tier) | Funnel: signup → first take → paywall |

---

## Phase 0 — Foundation (Days 1–3)

1. Create Next.js repo, deploy empty shell to Vercel.
2. Set up Supabase project: enable Google OAuth + email magic link.
3. Database schema (Postgres):

```
users          (id, email, name, niche, platform, language_pref, plan, free_takes_used, created_at)
prompts        (id, text, niche, format, language, spin_count)
takes          (id, user_id, prompt_id, duration_sec, transcript, language_detected,
                filler_count, pause_count, wpm, scores jsonb, feedback jsonb, created_at)
challenges     (id, user_id, type[7/30/90], amount_paid, days_completed, skips_used,
                status[active/completed/failed], razorpay_payment_id, started_at)
daily_credits  (id, challenge_id, date, amount, take_id)
subscriptions  (id, user_id, razorpay_subscription_id, plan, status, current_period_end)
```

4. Protected `/app` route group — everything below lives behind auth.

## Phase 1 — Core Loop: Spin → Record → Feedback (Days 4–12)

**This is the product. Get it working end-to-end before anything else.**

1. **Prompt engine**
   - Seed 300–500 prompts: niche (fitness, finance, tech, food, lifestyle, education) × format (hot take, storytime, tutorial-in-60s, react-to-trend, pitch-your-video).
   - Include Hindi/Hinglish prompts for each niche ("Apni field ka sabse controversial opinion 60 second mein defend karo").
   - `GET /api/prompt/spin?niche=&format=` returns random prompt, increments spin_count.
   - Onboarding (first login): pick niche(s), platform, preferred language (English / Hindi / Hinglish-mix).

2. **Recorder**
   - Browser `MediaRecorder` API, audio-only for MVP (webm/opus).
   - 60s countdown ring, waveform visual (wavesurfer.js), min 45s to count.
   - Upload blob to `/api/take` → Supabase Storage (or transcribe-and-discard if you promise privacy).

3. **Transcription (the Hindi/Hinglish part)**
   - Send audio to **Sarvam Saarika** with `language_code: "unknown"` — it auto-detects and handles Hindi↔English code-switching in one take.
   - Ask for Roman-script output for Hinglish so transcripts read the way creators talk ("matlab yeh cheez actually kaam karti hai"), not forced Devanagari.
   - Fallback: OpenAI Whisper `verbose_json` with word timestamps if Sarvam fails or language is neither.
   - Post-process with word timestamps: detect pauses (gaps > 1.5s), fillers — English set (um, uh, like, basically, actually, you know) + Hinglish set (matlab, yaar, toh, haan, wo kya hai na, I mean).

4. **AI feedback — one Claude call per take**
   - Input: transcript + filler/pause stats + prompt + platform.
   - Output (structured JSON):
   ```json
   {
     "hook_score": 0-100,        // would the first 3s stop a scroll?
     "retention_score": 0-100,   // dead air, buried point, weak payoff
     "delivery_score": 0-100,    // pacing, filler density, energy
     "drop_off_moments": [{"at": "0:22", "why": "..."}],
     "best_clip": {"start": "0:10", "end": "0:38"},
     "one_tip": "...",
     "rewritten_hooks": ["...", "...", "..."]
   }
   ```
   - Rubric prompt must judge like a short-form editor, not a speech coach. For Hinglish takes, feedback in the same language mix the creator used.

5. **Results screen**: transcript with fillers/pauses highlighted, 3 scores, drop-off markers on a timeline, hooks, one tip. This screen is the retention driver — make it feel like a report card worth screenshotting.

## Phase 2 — Dashboard & Streaks (Days 13–18)

1. **Home**: today's status (done/not done), current streak, spin button front and center.
2. **Streak logic**: a day counts if take ≥ 45s, before midnight IST (`Asia/Kolkata`). Store dates server-side; never trust client clock.
3. **History**: list of takes with scores; tap into any past transcript + feedback.
4. **Trends**: 7/30-day line chart of the three scores (recharts); filler-count trend; "your most common filler this week: matlab (14×)".
5. **Skip-day protection**: 1 skip per 7-day, 3 per 30-day, 6 per 90-day; auto-applied.

## Phase 3 — Content Repurposing (Days 19–24)

The differentiator: every yap produces publishable material.

1. After feedback, a second Claude call (or same call, extended) generates: cleaned-up script version, caption + hashtags for their platform, tweet/thread from the transcript — in English or Hinglish matching the take.
2. "Copy" buttons per asset; a **Content Bank** page collecting every generated asset, filterable by niche/date.
3. Gate this behind the paid plan — it's the strongest upgrade trigger.

## Phase 4 — Payments via Razorpay (Days 25–32)

1. **Free tier**: 5 completed takes, counter on `users.free_takes_used`, hard paywall after.
2. **Subscription (Practice plan)** — Razorpay **Subscriptions API**:
   - Create Plans in dashboard (e.g., ₹199/week, ₹499/month, ₹2,999 lifetime as one-time Order).
   - Checkout: Razorpay Checkout.js modal in-app; server creates subscription, client confirms.
   - Webhooks to `/api/webhooks/razorpay`: handle `subscription.charged`, `subscription.halted`, `payment.failed`. Verify webhook signature with secret. Update `subscriptions.status`.
3. **Challenge (streak money-back)** — one-time payment via **Orders API**:
   - ₹499 / 30-day, ₹1,499 / 90-day (price in INR, UPI-friendly).
   - Each completed day inserts a `daily_credits` row.
   - On streak completion → **Refunds API**: partial/full refund against the original `razorpay_payment_id`. This avoids RazorpayX payout compliance entirely — refunds go back to the original payment method automatically.
   - If streak fails past skip allowance → challenge marked failed, no refund, user keeps practice access for the period.
4. Test everything in Razorpay Test Mode before going live; live mode needs KYC done on your Razorpay account.

## Phase 5 — Polish & Launch (Days 33–40)

1. PWA manifest + install prompt (creators will use this on phones).
2. Daily reminder: email via Resend (free tier) at their chosen hour; WhatsApp reminders later via interakt/AiSensy if retention needs it.
3. Rate limiting on transcription/LLM endpoints (upstash ratelimit) — protect your API costs.
4. PostHog events: signup, first_take, take_completed, paywall_hit, payment_success.
5. Seed 10–20 beta creators, watch where they drop, fix, then open up.

---

## APIs you need (and what they cost)

| API | For | Get it from | Cost ballpark |
|---|---|---|---|
| **Sarvam AI** (Saarika STT) | Hindi/Hinglish transcription | dashboard.sarvam.ai | Free credits to start; ~₹30/hr of audio after |
| **OpenAI Whisper** | English STT fallback + timestamps | platform.openai.com | $0.006/min (~₹0.50/min) |
| **Claude API** | Scoring, hooks, repurposing | console.anthropic.com | ~₹1–2 per take on Sonnet |
| **Razorpay** | Orders, Subscriptions, Refunds, Webhooks | dashboard.razorpay.com (needs KYC) | 2% per transaction, no setup fee |
| **Supabase** | Auth, DB, storage | supabase.com | Free tier covers MVP |
| **Vercel** | Hosting | vercel.com | Free tier covers MVP |
| **Resend** | Reminder emails | resend.com | Free 100/day |
| **PostHog** | Analytics | posthog.com | Free 1M events/mo |

**Per-take unit cost**: ~₹2–3 (STT + LLM). 5 free takes ≈ ₹15 CAC-equivalent per signup — cheap enough.

**No API needed for**: recording (browser MediaRecorder), waveforms, streak logic, filler detection (dictionary + timestamps), charts.

---

## What I can build for you right now, in this session

- The full Next.js app scaffold: schema, spin endpoint, recorder UI, results screen
- The Claude feedback rubric prompt (the moat — worth iterating on together)
- Filler/pause detection code for English + Hinglish
- Razorpay webhook handler + refund-on-completion logic
- Seed prompt bank (English + Hinglish) per niche

What needs **your** action: creating accounts/keys for Sarvam, OpenAI, Anthropic, Razorpay (KYC), Supabase, Vercel.

## Order of what matters

Weeks 1–2: core loop working with your own voice, Hinglish included. Week 3: dashboard + streaks. Week 4: repurposing. Week 5: Razorpay. Don't touch payments until 10 people have used the free loop and come back on day 2 — retention proves the product; payments just collect on it.
