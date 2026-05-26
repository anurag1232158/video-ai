// app/api/generate-script/route.ts
import { NextRequest, NextResponse } from "next/server";
import Groq from "groq-sdk";

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY! });

export async function POST(req: NextRequest) {
  try {
    const { prompt } = await req.json();
    
    if (!prompt) {
      return NextResponse.json({ error: "No prompt provided" }, { status: 400 });
    }

    const response = await groq.chat.completions.create({
      model: "llama-3.3-70b-versatile",
      messages: [
        {
          role: "system",
          content: `You are a professional video scriptwriter. Write engaging, concise 30-45 second video narration scripts.
Return ONLY the script text — no title, no stage directions, no formatting. Just the words to be spoken.`,
        },
        {
          role: "user",
          content: `Write a 30-45 second video script about: ${prompt}`,
        },
      ],
      max_tokens: 300,
    });

    const script = response.choices[0]?.message?.content?.trim();
    if (!script) throw new Error("Failed to generate script");

    return NextResponse.json({ script });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Unknown error";
    console.error("Script generation error:", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}