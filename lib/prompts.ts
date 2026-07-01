import type { Prompt, Niche, Format, Lang } from "./types";

// Seed prompt bank — Phase 2 moves this into Postgres (prompts table).
// Format: niche × format × language. Add liberally; ~500 is the target.

let i = 0;
const p = (text: string, niche: Niche, format: Format, lang: Lang): Prompt => ({
  id: `p${++i}`,
  text,
  niche,
  format,
  lang,
});

export const PROMPTS: Prompt[] = [
  // ---------- FITNESS ----------
  p("Defend your most controversial fitness opinion in 60 seconds.", "fitness", "hot-take", "en"),
  p("Cardio is overrated for fat loss. Agree or destroy this take.", "fitness", "hot-take", "en"),
  p("Tell the story of your worst gym fail — and what it taught you.", "fitness", "storytime", "en"),
  p("Teach a complete beginner one exercise cue that fixes everything.", "fitness", "tutorial-60s", "en"),
  p("React to: '75 Hard is just disordered eating with a hashtag.'", "fitness", "react-to-trend", "en"),
  p("Pitch your last workout video to someone who'd scroll past it.", "fitness", "pitch", "en"),
  p("Gym mein sabse bada scam kya hai? 60 second mein expose karo.", "fitness", "hot-take", "hinglish"),
  p("Apna worst gym moment sunao — aur usse kya seekha.", "fitness", "storytime", "hinglish"),
  p("Ek beginner ko squat ka sabse important cue samjhao, simple bhasha mein.", "fitness", "tutorial-60s", "hinglish"),
  p("'Desi diet se bodybuilding nahi hoti' — is take pe react karo.", "fitness", "react-to-trend", "hinglish"),

  // ---------- FINANCE ----------
  p("The worst financial advice that everyone still repeats. Go.", "finance", "hot-take", "en"),
  p("Renting is smarter than buying in 2026. Defend or demolish.", "finance", "hot-take", "en"),
  p("Tell the story of your first bad money decision.", "finance", "storytime", "en"),
  p("Explain SIPs to a 19-year-old with their first paycheck.", "finance", "tutorial-60s", "en"),
  p("React to: 'Credit cards are a trap, cut them all up.'", "finance", "react-to-trend", "en"),
  p("Pitch why someone should watch your money content over a finfluencer with 2M followers.", "finance", "pitch", "en"),
  p("Middle class ki sabse badi paisa galti kya hai? Bina rukke bolo.", "finance", "hot-take", "hinglish"),
  p("Apni pehli salary ka sabse bewakoofi wala kharcha — poori kahani.", "finance", "storytime", "hinglish"),
  p("Mutual funds ko chai ki tapri wali bhasha mein samjhao.", "finance", "tutorial-60s", "hinglish"),
  p("'Gold hi best investment hai' — dadi ki advice pe react karo.", "finance", "react-to-trend", "hinglish"),

  // ---------- TECH ----------
  p("The tech product everyone loves that you think is mid. Explain.", "tech", "hot-take", "en"),
  p("AI will make junior developers obsolete. Your take, no hedging.", "tech", "hot-take", "en"),
  p("Story of the bug or tech disaster that almost broke you.", "tech", "storytime", "en"),
  p("Explain what an API is using only a restaurant analogy.", "tech", "tutorial-60s", "en"),
  p("React to the latest 'iPhone vs Android' war in your feed.", "tech", "react-to-trend", "en"),
  p("Pitch your tech channel to a recruiter in one breath.", "tech", "pitch", "en"),
  p("Sabse overhyped tech product kaunsa hai? Roast karo.", "tech", "hot-take", "hinglish"),
  p("Wo raat jab production server crash hua — kahani sunao.", "tech", "storytime", "hinglish"),
  p("AI kya hai — apne papa ko samjhao, jargon-free.", "tech", "tutorial-60s", "hinglish"),
  p("'Coding seekhna ab waste of time hai' — is reel pe react karo.", "tech", "react-to-trend", "hinglish"),

  // ---------- FOOD ----------
  p("The most overrated dish on every restaurant menu. Roast it.", "food", "hot-take", "en"),
  p("Tell the story of the worst thing you ever cooked.", "food", "storytime", "en"),
  p("Teach one kitchen trick that instantly makes anyone cook better.", "food", "tutorial-60s", "en"),
  p("React to: 'Street food is unhygienic and not worth the risk.'", "food", "react-to-trend", "en"),
  p("Pitch your food page to a brand that ghosted you.", "food", "pitch", "en"),
  p("Biryani mein aloo — sahi ya galat? Ye war khatam karo aaj.", "food", "hot-take", "hinglish"),
  p("Ghar ka khana vs restaurant — ek memory ke saath defend karo.", "food", "storytime", "hinglish"),
  p("Maggi ko next level banane ki ek trick sikhao.", "food", "tutorial-60s", "hinglish"),

  // ---------- LIFESTYLE ----------
  p("The productivity trend that's actually making people miserable.", "lifestyle", "hot-take", "en"),
  p("Tell the story of a habit that changed your year.", "lifestyle", "storytime", "en"),
  p("Teach your morning routine in 60 seconds — only the parts that matter.", "lifestyle", "tutorial-60s", "en"),
  p("React to: '5AM club is just sleep deprivation with branding.'", "lifestyle", "react-to-trend", "en"),
  p("Pitch your lifestyle content to someone who says it's all fake.", "lifestyle", "pitch", "en"),
  p("Log 'hustle culture' ke naam pe khud ko barbaad kar rahe hain — take do.", "lifestyle", "hot-take", "hinglish"),
  p("Ek aadat jisne aapki zindagi badal di — kahani ke saath.", "lifestyle", "storytime", "hinglish"),

  // ---------- EDUCATION ----------
  p("The subject schools teach completely wrong. Fix it in 60 seconds.", "education", "hot-take", "en"),
  p("Story of a teacher who changed how you think.", "education", "storytime", "en"),
  p("Teach any concept you love to a bored 14-year-old.", "education", "tutorial-60s", "en"),
  p("React to: 'Degrees are worthless now, just learn from YouTube.'", "education", "react-to-trend", "en"),
  p("Pitch your study-tips channel to a parent who distrusts screens.", "education", "pitch", "en"),
  p("Rattafication system ko 60 second mein dismantle karo.", "education", "hot-take", "hinglish"),
  p("Board exam ki ek aisi memory jo aaj bhi yaad hai — sunao.", "education", "storytime", "hinglish"),
];

export function spinPrompt(opts: {
  niche?: string;
  format?: string;
  lang?: string;
}): Prompt {
  let pool = PROMPTS;
  if (opts.niche) pool = pool.filter((x) => x.niche === opts.niche);
  if (opts.format) pool = pool.filter((x) => x.format === opts.format);
  if (opts.lang && opts.lang !== "any")
    pool = pool.filter((x) => x.lang === opts.lang);
  if (pool.length === 0) pool = PROMPTS;
  return pool[Math.floor(Math.random() * pool.length)];
}

export const NICHES: Niche[] = [
  "fitness",
  "finance",
  "tech",
  "food",
  "lifestyle",
  "education",
];

export const FORMATS: { id: Format; label: string }[] = [
  { id: "hot-take", label: "🔥 Hot take" },
  { id: "storytime", label: "📖 Storytime" },
  { id: "tutorial-60s", label: "🎓 Teach in 60s" },
  { id: "react-to-trend", label: "👀 React" },
  { id: "pitch", label: "🎯 Pitch" },
];
