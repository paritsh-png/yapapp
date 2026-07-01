import type { TranscriptAnalysis, Word } from "./types";
import { analyzeWords, computeWpm } from "./fillers";

/**
 * Transcription pipeline:
 *   1. Sarvam AI Saarika  — primary. Built for Indian languages, handles
 *      Hindi<->English code-switching (Hinglish) in a single take.
 *   2. OpenAI Whisper     — fallback, word-level timestamps via verbose_json.
 *   3. Mock               — no keys set: returns a fake Hinglish transcript
 *      so the whole loop is testable for free.
 *
 * NOTE: verify request/response shapes against current docs before launch:
 *   Sarvam: https://docs.sarvam.ai (speech-to-text, model saarika)
 *   OpenAI: https://platform.openai.com/docs/api-reference/audio
 */

export async function transcribe(
  audio: Blob,
  durationSec: number,
  langPref: string
): Promise<TranscriptAnalysis> {
  let raw: { words: Word[]; transcript: string; language: string; provider: TranscriptAnalysis["provider"] } | null = null;

  if (process.env.SARVAM_API_KEY) {
    try {
      raw = await sarvamTranscribe(audio, langPref);
    } catch (e) {
      console.error("Sarvam failed, trying Whisper:", e);
    }
  }
  if (!raw && process.env.OPENAI_API_KEY) {
    try {
      raw = await whisperTranscribe(audio, langPref);
    } catch (e) {
      console.error("Whisper failed:", e);
    }
  }
  if (!raw) raw = mockTranscribe(durationSec, langPref);

  const { words, pauses, fillerCount, fillerBreakdown } = analyzeWords(raw.words);
  return {
    transcript: raw.transcript,
    words,
    pauses,
    fillerCount,
    fillerBreakdown,
    wpm: computeWpm(raw.words, durationSec),
    languageDetected: raw.language,
    provider: raw.provider,
  };
}

// ---------------------------------------------------------------- Sarvam
async function sarvamTranscribe(audio: Blob, langPref: string) {
  const form = new FormData();
  form.append("file", audio, "take.webm");
  form.append("model", "saarika:v2.5");
  // "unknown" lets Saarika auto-detect and handle code-mixed Hinglish.
  form.append("language_code", langPref === "en" ? "en-IN" : "unknown");
  form.append("with_timestamps", "true");

  const res = await fetch("https://api.sarvam.ai/speech-to-text", {
    method: "POST",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY! },
    body: form,
  });
  if (!res.ok) throw new Error(`Sarvam ${res.status}: ${await res.text()}`);
  const data = await res.json();

  // Expected shape: { transcript, language_code, timestamps: { words, start_time_seconds, end_time_seconds } }
  const ts = data.timestamps;
  const words: Word[] = (ts?.words ?? []).map((w: string, i: number) => ({
    word: w,
    start: ts.start_time_seconds[i],
    end: ts.end_time_seconds[i],
  }));
  return {
    transcript: data.transcript as string,
    words: words.length ? words : approximateWords(data.transcript),
    language: (data.language_code as string) ?? "unknown",
    provider: "sarvam" as const,
  };
}

// --------------------------------------------------------------- Whisper
async function whisperTranscribe(audio: Blob, langPref: string) {
  const form = new FormData();
  form.append("file", audio, "take.webm");
  form.append("model", "whisper-1");
  form.append("response_format", "verbose_json");
  form.append("timestamp_granularities[]", "word");
  if (langPref === "hinglish") form.append("language", "hi");
  if (langPref === "en") form.append("language", "en");

  const res = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: form,
  });
  if (!res.ok) throw new Error(`Whisper ${res.status}: ${await res.text()}`);
  const data = await res.json();

  const words: Word[] = (data.words ?? []).map((w: any) => ({
    word: w.word,
    start: w.start,
    end: w.end,
  }));
  return {
    transcript: data.text as string,
    words: words.length ? words : approximateWords(data.text),
    language: (data.language as string) ?? "unknown",
    provider: "whisper" as const,
  };
}

// If a provider returns no word timestamps, spread words evenly (degrades
// pause detection but keeps filler detection working).
function approximateWords(transcript: string): Word[] {
  const tokens = transcript.split(/\s+/).filter(Boolean);
  const per = 60 / Math.max(tokens.length, 1);
  return tokens.map((t, i) => ({ word: t, start: i * per, end: (i + 1) * per - 0.05 }));
}

// ------------------------------------------------------------------ Mock
function mockTranscribe(durationSec: number, langPref: string) {
  const en =
    "So um the thing nobody tells you about content is that consistency literally beats talent. I mean I posted daily for two weeks and honestly the third video kind of blew up. You know the algorithm doesn't reward perfect it rewards um present. Basically show up every single day and the camera stops feeling like a judge and starts feeling like a friend.";
  const hi =
    "Matlab dekho content creation mein sabse bada myth ye hai ki talent chahiye. Yaar maine khud do hafte daily post kiya aur um teesri video actually viral ho gayi. Wo kya hai na algorithm perfect ko reward nahi karta consistent ko karta hai. Toh basically roz camera on karo bas aur baaki sab apne aap aata hai.";
  const transcript = langPref === "hinglish" ? hi : en;

  const tokens = transcript.split(/\s+/);
  const per = durationSec / tokens.length;
  const words: Word[] = tokens.map((t, idx) => {
    // Inject a couple of fake pauses so the UI shows pause chips.
    const gap = idx === 12 || idx === 34 ? 1.8 : 0;
    const start = idx * per + (idx > 12 ? 1.8 : 0) + (idx > 34 ? 1.8 : 0);
    return { word: t, start, end: start + per - 0.05 + gap * 0 };
  });

  return {
    transcript,
    words,
    language: langPref === "hinglish" ? "hi-mixed (mock)" : "en (mock)",
    provider: "mock" as const,
  };
}
