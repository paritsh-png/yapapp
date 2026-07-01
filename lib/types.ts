export type Niche =
  | "fitness"
  | "finance"
  | "tech"
  | "food"
  | "lifestyle"
  | "education";

export type Format =
  | "hot-take"
  | "storytime"
  | "tutorial-60s"
  | "react-to-trend"
  | "pitch";

export type Lang = "en" | "hinglish";

export interface Prompt {
  id: string;
  text: string;
  niche: Niche;
  format: Format;
  lang: Lang;
}

export interface Word {
  word: string;
  start: number; // seconds
  end: number;
  isFiller?: boolean;
}

export interface PauseGap {
  afterWordIndex: number;
  duration: number; // seconds
}

export interface TranscriptAnalysis {
  transcript: string;
  words: Word[];
  pauses: PauseGap[];
  fillerCount: number;
  fillerBreakdown: Record<string, number>;
  wpm: number;
  languageDetected: string;
  provider: "sarvam" | "whisper" | "mock";
}

export interface Feedback {
  hook_score: number;
  retention_score: number;
  delivery_score: number;
  drop_off_moments: { at: string; why: string }[];
  best_clip: { start: string; end: string; why: string };
  one_tip: string;
  rewritten_hooks: string[];
  mock?: boolean;
}

export interface TakeResult {
  prompt: Prompt;
  durationSec: number;
  completed: boolean; // >= 45s
  analysis: TranscriptAnalysis;
  feedback: Feedback;
}
