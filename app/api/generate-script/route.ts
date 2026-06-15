import { NextRequest, NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json({ error: "ANTHROPIC_API_KEY missing in .env.local" }, { status: 500 });
  }
  const body = await req.json();
  const { topic, tone = "engaging", duration = 60, lang = "Hinglish" } = body;
  if (!topic) {
    return NextResponse.json({ error: "Topic is required" }, { status: 400 });
  }
  const words = Math.round((Number(duration) / 60) * 130);
  const langInstruction =
    lang.includes("Hindi") ? "Hindi mein likho (Devanagari)." :
    lang.includes("English") ? "Write in English." :
    lang.includes("Auto") ? "Use whatever language feels best for the topic." :
    "Hinglish mein likho (mix of Hindi aur English).";
  const systemPrompt = `You are a professional video scriptwriter.
Write concise, visually rich video scripts that work well as AI video generation prompts.
Each script should describe vivid scenes, actions, and atmosphere.
${langInstruction}
Keep it to approximately ${words} words.
Return ONLY the script text, no headings or metadata.`;
  const userPrompt = `Write a ${tone} video script about: "${topic}"
The script should be vivid and visual — describe scenes, movements, colors, atmosphere.
Make it compelling and suitable for AI video generation.`;

  console.log(`[generate-script] topic="${topic}" tone=${tone} dur=${duration}s lang=${lang}`);
  try {
    const msg = await client.messages.create({
      model: "claude-sonnet-4-6",
      max_tokens: 1024,
      messages: [{ role: "user", content: userPrompt }],
      system: systemPrompt,
    });
    const script = msg.content
      .filter(b => b.type === "text")
      .map(b => (b as { type: "text"; text: string }).text)
      .join("\n");

    return NextResponse.json({ success: true, script });
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message || "Script generation failed";
    console.error("[generate-script]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}