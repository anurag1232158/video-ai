import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("query") || "nature";
  
  const res = await fetch(
    `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&per_page=3&orientation=landscape`,
    { headers: { Authorization: process.env.PEXELS_API_KEY! } }
  );
  
  const data = await res.json();
  const video = data.videos?.[0];
  const file = video?.video_files?.find((f: {quality: string}) => f.quality === "sd") || video?.video_files?.[0];
  
  return NextResponse.json({ url: file?.link || null });
}