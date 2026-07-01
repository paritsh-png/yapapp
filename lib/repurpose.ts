import Anthropic from "@anthropic-ai/sdk";

/**
 * Phase 3: turn a raw yap into publishable assets. One Claude call.
 * Mock mode (no ANTHROPIC_API_KEY) returns realistic samples so the UI
 * works for free. Phase 4 gates this behind the paid plan.
 */

export interface ContentAssets {
  clean_script: string;   // the take, tightened — speakable in ~45s
  titles: string[];       // 3 video title / cover-text options
  caption: string;        // platform-ready caption
  hashtags: string[];     // 8-12, niche-relevant, no spam
  thread: string[];       // 3-5 tweet thread from the take's idea
  mock?: boolean;
}

const SYSTEM = `You are a short-form content strategist who repurposes a creator's raw 60-second spoken take into publishable assets. You keep the creator's exact voice — their slang, their energy, their language mix. If the transcript is Hinglish, every asset is Hinglish (Roman script). If English, English.

Rules:
- clean_script: rewrite the transcript tightened for re-recording. Cut fillers and false starts, keep their phrasing and personality. Must be speakable in about 45 seconds. Do NOT formalize their voice.
- titles: 3 options for video title / on-screen cover text. Under 8 words each. Curiosity or claim, no clickbait cringe.
- caption: one caption for the target platform. 1-3 short lines + a question or CTA that invites comments. No hashtag dump inside the caption.
- hashtags: 8-12 tags. Mix 2-3 broad, 5-7 niche, 1-2 micro. No banned/spammy tags.
- thread: the take's core idea as a 3-5 post thread. First post must hook standalone. Each post under 260 chars.

Return ONLY valid JSON:
{"clean_script": "...", "titles": ["..."], "caption": "...", "hashtags": ["..."], "thread": ["..."]}`;

export async function repurpose(
  transcript: string,
  promptText: string,
  niche: string,
  platform: string
): Promise<ContentAssets> {
  if (!process.env.ANTHROPIC_API_KEY) return mockAssets(transcript);

  const client = new Anthropic();
  const res = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5",
    max_tokens: 1600,
    system: SYSTEM,
    messages: [
      {
        role: "user",
        content: `PROMPT SPOKEN ON: "${promptText}" (niche: ${niche})
TARGET PLATFORM: ${platform}

RAW TRANSCRIPT:
${transcript}`,
      },
    ],
  });

  const text = res.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("");
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  return JSON.parse(json) as ContentAssets;
}

function mockAssets(transcript: string): ContentAssets {
  const hinglish = /matlab|yaar|nahi|karo|hai/i.test(transcript);
  if (hinglish) {
    return {
      clean_script:
        "Content creation ka sabse bada myth: talent chahiye. Galat. Maine do hafte daily post kiya — teesri video viral ho gayi. Algorithm perfect ko reward nahi karta, consistent ko karta hai. Roz camera on karo. Bas. Baaki sab apne aap aata hai.",
      titles: [
        "Talent ka myth, 60 second mein",
        "Do hafte daily post kiya — ye hua",
        "Algorithm ko perfect nahi chahiye",
      ],
      caption:
        "Do hafte daily post karne se jo seekha, wo 4 saal ke overthinking se nahi seekha.\n\nAap kitne din se 'perfect video' ka wait kar rahe ho? 👇",
      hashtags: [
        "#contentcreator", "#creatortips", "#reelsindia", "#hinglish",
        "#consistencyiskey", "#creatoreconomy", "#desicreator",
        "#contentstrategy", "#growonline", "#dailycontent",
      ],
      thread: [
        "Content creation ka sabse bada jhooth: 'talent chahiye.' Maine do hafte mein isko galat prove kiya. 🧵",
        "Din 1-13: average videos, average views. Din 14: ek video viral. Difference? Kuch nahi. Bas main quit nahi hua tha.",
        "Algorithm perfect creators ko reward nahi karta. Present creators ko karta hai. Jo roz dikhta hai, wohi grow karta hai.",
        "Aaj se: roz ek take. 60 second. Bina script. Do hafte baad khud dekhna kya hota hai.",
      ],
      mock: true,
    };
  }
  return {
    clean_script:
      "The biggest myth in content creation: you need talent. Wrong. I posted daily for two weeks — the third video blew up. The algorithm doesn't reward perfect, it rewards present. Turn the camera on every day. That's it. Everything else compounds.",
    titles: [
      "The talent myth, debunked in 60s",
      "I posted daily for 14 days — here's what happened",
      "The algorithm doesn't want perfect",
    ],
    caption:
      "Two weeks of daily posting taught me more than four years of overthinking.\n\nHow long have you been waiting for the 'perfect video'? 👇",
    hashtags: [
      "#contentcreator", "#creatortips", "#shorts", "#consistency",
      "#creatoreconomy", "#contentstrategy", "#growyourchannel",
      "#dailycontent", "#creatorlife", "#postdaily",
    ],
    thread: [
      "The biggest lie in content creation: 'you need talent.' I disproved it in two weeks. 🧵",
      "Days 1-13: average videos, average views. Day 14: one blew up. The difference? Nothing. I just hadn't quit yet.",
      "The algorithm doesn't reward perfect creators. It rewards present ones. Whoever shows up daily, grows.",
      "Starting today: one take a day. 60 seconds. No script. Check back in two weeks.",
    ],
    mock: true,
  };
}
