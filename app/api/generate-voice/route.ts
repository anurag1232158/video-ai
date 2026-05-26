export async function POST(req: Request) {
  const { script } = await req.json();

  // Fake placeholder (replace with real TTS API)
  return Response.json({
    success: true,
    audio: "https://example.com/audio.mp3",
  });
}