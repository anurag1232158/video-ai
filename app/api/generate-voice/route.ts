import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { text, lang = "Hinglish" } = body;
  if (!text) {
    return NextResponse.json({ error: "Text is required" }, { status: 400 });
  }
  if (!process.env.GOOGLE_TTS_API_KEY) {
    return NextResponse.json({ error: "GOOGLE_TTS_API_KEY missing in .env.local" }, { status: 500 });
  }

  const voiceName = lang.includes("English") ? "en-IN-Wavenet-D" : "hi-IN-Wavenet-D";
  const languageCode = lang.includes("English") ? "en-IN" : "hi-IN";

  try {
    const res = await fetch(
      `https://texttospeech.googleapis.com/v1/text:synthesize?key=${process.env.GOOGLE_TTS_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          input: { text },
          voice: { languageCode, name: voiceName },
          audioConfig: { audioEncoding: "MP3", speakingRate: 1.0 },
        }),
      }
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Google TTS error: ${errText}`);
    }
    const data = await res.json();
    return NextResponse.json({ success: true, audio: data.audioContent });
  } catch (err: unknown) {
    
  const msg = (err as { message?: string })?.message || "TTS generation failed";
  console.error("[generate-voice]", msg);
  return NextResponse.json({ error: msg }, { status: 500 });
  }

}