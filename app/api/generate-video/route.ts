import { NextRequest, NextResponse } from "next/server";

// ─────────────────────────────────────────────────────────────────────────────
// FREE Video Generation Strategy:
// 1. Groq (FREE) → Generate scene descriptions from topic (style-aware)
// 2. Pexels (FREE) → Fetch matching stock videos for each scene
// 3. Return compiled video clips → Frontend stitches/plays them
// ─────────────────────────────────────────────────────────────────────────────

interface PexelsVideo {
  id: number;
  url: string;
  image: string;
  duration: number;
  video_files: { link: string; quality: string; width: number }[];
}

function styleHint(style: string): string {
  switch (style) {
    case "Anime":
      return "animated, illustration-style, colorful, stylized, cartoon, motion graphics";
    case "Documentary":
      return "realistic, interview, b-roll, real-world footage, journalistic";
    case "Realistic":
      return "photorealistic, real-life, candid, everyday life footage";
    case "Nature":
      return "landscape, wildlife, outdoors, scenery, natural environment";
    case "Cinematic":
    default:
      return "cinematic, dramatic lighting, slow motion, high production value";
  }
}

async function getGroqScript(topic: string, lang: string, style: string): Promise<string[]> {
  const hint = styleHint(style);

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 500,
      messages: [
        {
          role: "system",
          content: `You are a video script writer. Given a topic and a visual style, return EXACTLY 4 short search keywords (one per line) that describe visual scenes for that topic, matching the requested style. The style is "${style}" — keywords should lean toward: ${hint}. Each keyword should be 2-4 words suitable for stock video search (Pexels). Return ONLY the keywords, no numbers, no explanation.`,
        },
        {
          role: "user",
          content: `Topic: "${topic}"\nStyle: ${style}\nLanguage preference: ${lang}\nGive 4 visual scene keywords for stock video search matching the "${style}" style.`,
        },
      ],
    }),
  });

  if (!res.ok) throw new Error("Groq API failed");
  const data = await res.json();
  const text: string = data.choices?.[0]?.message?.content || topic;
  const lines = text.split("\n").map((l: string) => l.trim()).filter(Boolean).slice(0, 4);
  return lines.length > 0 ? lines : [topic];
}

async function searchPexelsVideo(query: string, style: string): Promise<string | null> {
  if (!process.env.PEXELS_API_KEY) return null;

  // For Nature style, bias query toward nature/landscape if not already implied
  const finalQuery =
    style === "Nature" ? `${query} nature landscape` : query;

  const res = await fetch(
    `https://api.pexels.com/videos/search?query=${encodeURIComponent(finalQuery)}&per_page=5&orientation=landscape&size=medium`,
    { headers: { Authorization: process.env.PEXELS_API_KEY } }
  );

  if (!res.ok) return null;
  const data = await res.json();
  const videos: PexelsVideo[] = data.videos || [];
  if (videos.length === 0) return null;

  // pick a random one among top results to avoid repetitive same-video results
  const video = videos[Math.floor(Math.random() * videos.length)];

  // prefer HD, fallback to SD
  const file =
    video.video_files.find(f => f.quality === "hd" && f.width <= 1280) ||
    video.video_files.find(f => f.quality === "sd") ||
    video.video_files[0];

  return file?.link || null;
}

async function getGroqNarration(topic: string, lang: string, style: string): Promise<string> {
  const langInstr =
    lang.includes("Hindi") ? "Hindi mein (Devanagari script)" :
    lang.includes("English") ? "in English" :
    "in Hinglish (mix of Hindi and English)";

  const styleTone =
    style === "Documentary" ? "informative, factual, narrator-style" :
    style === "Anime" ? "energetic, fun, expressive" :
    style === "Nature" ? "calm, descriptive, atmospheric" :
    style === "Realistic" ? "conversational, grounded, relatable" :
    "punchy, dramatic, cinematic";

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.GROQ_API_KEY}`,
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      max_tokens: 300,
      messages: [
        {
          role: "system",
          content: `You are a video narrator. Write a short, engaging video narration script ${langInstr}. Tone should be ${styleTone}, matching a "${style}" video style. Keep it under 80 words.`,
        },
        { role: "user", content: `Write narration for a video about: "${topic}"` },
      ],
    }),
  });

  if (!res.ok) return topic;
  const data = await res.json();
  return data.choices?.[0]?.message?.content || topic;
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { script: topic, lang = "Hinglish", style = "Cinematic", duration = "5" } = body;
  if (!topic) {
    return NextResponse.json({ error: "Topic/prompt required" }, { status: 400 });
  }
  if (!process.env.GROQ_API_KEY) {
    return NextResponse.json({ error: "GROQ_API_KEY missing in .env.local" }, { status: 500 });
  }
  if (!process.env.PEXELS_API_KEY) {
    return NextResponse.json({ error: "PEXELS_API_KEY missing in .env.local" }, { status: 500 });
  }
  console.log(`[generate-video-free] topic="${topic}" style="${style}"`);
  try {
  const sceneKeywords = await getGroqScript(topic, lang, style);
  console.log("[generate-video-free] scenes:", sceneKeywords);
  const videoPromises = sceneKeywords.map(kw => searchPexelsVideo(kw, style));
  const videoResults  = await Promise.all(videoPromises);
  const videoClips    = videoResults.filter(Boolean) as string[];
  const narration = await getGroqNarration(topic, lang, style);
  if (videoClips.length === 0) {
      return NextResponse.json(
        { error: "Koi video clips nahi mile. Pexels API key check karo." },
        { status: 500 }
      );
  }
  console.log(`[generate-video-free] found ${videoClips.length} clips`);
  return NextResponse.json({
      success: true,
      type: "compilation",
      video: videoClips[0],
      clips: videoClips,
      narration,
      scenes: sceneKeywords,
      style,
      duration: Number(duration),
  });

  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message || "Generation failed";
    console.error("[generate-video-free]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}