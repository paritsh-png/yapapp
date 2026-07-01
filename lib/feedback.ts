import Anthropic from "@anthropic-ai/sdk";
import type { Feedback, TranscriptAnalysis, Prompt } from "./types";

/**
 * The rubric is the moat. Judge like a short-form editor, not a speech coach.
 * One structured-output call per take. Falls back to mock feedback when
 * ANTHROPIC_API_KEY is not set so the loop is testable for free.
 */

const RUBRIC = `You are a ruthless but constructive short-form video editor who has cut thousands of Reels/Shorts for Indian and global creators. You judge a 60-second spoken take the way an editor judges raw footage: would this hold a stranger's attention?

You are NOT a public speaking coach. Do not reward formality. Reward energy, specificity, curiosity gaps, and payoffs.

Scoring (0-100 each):
- hook_score: Would the FIRST ~3 seconds stop a scroll? Generic openers ("so today I want to talk about...") score under 40. A claim, a question, a mid-action start, or a specific detail scores high.
- retention_score: Does every 10-second block earn the next one? Penalize: buried ledes, dead air, points repeated without escalation, endings that fizzle. Reward: open loops, escalation, a clear payoff.
- delivery_score: Pacing and presence from the stats provided (wpm, filler density, pauses). 130-170 wpm is the short-form sweet spot. Heavy filler density (>1 per 15 words) caps this at 60.

Language rule: reply in the SAME language mix as the transcript. If the take is Hinglish, write feedback in natural Hinglish (Roman script). If English, English.

Return ONLY valid JSON matching exactly:
{
  "hook_score": number,
  "retention_score": number,
  "delivery_score": number,
  "drop_off_moments": [{"at": "M:SS", "why": "one blunt sentence"}],
  "best_clip": {"start": "M:SS", "end": "M:SS", "why": "why this segment is the strongest"},
  "one_tip": "ONE specific, doable instruction for tomorrow's take",
  "rewritten_hooks": ["3 rewritten opening lines in the creator's voice and language mix"]
}
2-4 drop_off_moments. Hooks must be speakable in under 4 seconds each.`;

export async function getFeedback(
  analysis: TranscriptAnalysis,
  prompt: Prompt,
  durationSec: number,
  platform: string
): Promise<Feedback> {
  if (!process.env.ANTHROPIC_API_KEY) return mockFeedback(analysis);

  const client = new Anthropic();
  const pausesDesc = analysis.pauses
    .map((p) => `${p.duration}s pause after word ${p.afterWordIndex}`)
    .join("; ") || "none";

  const userMsg = `PROMPT THE CREATOR SPOKE ON: "${prompt.text}" (${prompt.niche} / ${prompt.format})
TARGET PLATFORM: ${platform}
DURATION: ${durationSec}s | WPM: ${analysis.wpm} | FILLERS: ${analysis.fillerCount} (${JSON.stringify(analysis.fillerBreakdown)})
PAUSES: ${pausesDesc}
DETECTED LANGUAGE: ${analysis.languageDetected}

TRANSCRIPT:
${analysis.transcript}`;

  const res = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5",
    max_tokens: 1200,
    system: RUBRIC,
    messages: [{ role: "user", content: userMsg }],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(json) as Feedback;
}

function mockFeedback(analysis: TranscriptAnalysis): Feedback {
  const hinglish = analysis.languageDetected.startsWith("hi");
  return {
    hook_score: 46,
    retention_score: 63,
    delivery_score: analysis.fillerCount > 6 ? 55 : 68,
    drop_off_moments: [
      {
        at: "0:03",
        why: hinglish
          ? "Opening generic hai — 'matlab dekho' se koi nahi rukta. Claim se shuru karo."
          : "Generic opener — nobody stops scrolling for 'so um the thing is'. Start with the claim.",
      },
      {
        at: "0:31",
        why: hinglish
          ? "Yahan point repeat ho raha hai bina escalation ke — viewer swipe kar dega."
          : "You repeat the point without escalating — this is where a viewer swipes away.",
      },
    ],
    best_clip: {
      start: "0:12",
      end: "0:38",
      why: hinglish
        ? "Personal example + specific result — yehi actual hook hai. Isse video shuru karo."
        : "The personal example with a specific result — this is your real hook. Open with it.",
    },
    one_tip: hinglish
      ? "Kal ka take apni STORY se shuru karo, setup se nahi. Pehli line: result batao."
      : "Start tomorrow's take with the story, not the setup. First line: state the result.",
    rewritten_hooks: hinglish
      ? [
          "Do hafte daily post kiya — teesri video ne sab badal diya.",
          "Talent ka myth aaj khatam karte hain, 60 second do.",
          "Algorithm ko perfect nahi, present chahiye — proof ye raha.",
        ]
      : [
          "I posted daily for two weeks — the third video changed everything.",
          "Consistency beats talent, and I have the receipts.",
          "The algorithm doesn't want perfect. It wants present. Here's proof.",
        ],
    mock: true,
  };
}
