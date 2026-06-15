import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  if (!process.env.PEXELS_API_KEY) {
    return NextResponse.json({ error: "PEXELS_API_KEY missing in .env.local" }, { status: 500 });
  }

  const body = await req.json();
  const { query, orientation = "landscape", per_page = 12 } = body;

  if (!query) {
    return NextResponse.json({ error: "Search query is required" }, { status: 400 });
  }

  const url = `https://api.pexels.com/videos/search?query=${encodeURIComponent(query)}&orientation=${orientation}&per_page=${per_page}&size=medium`;

  try {
    const res = await fetch(url, {
      headers: { Authorization: process.env.PEXELS_API_KEY! },
    });

    if (!res.ok) {
      const text = await res.text();
      throw new Error(`Pexels API error ${res.status}: ${text}`);
    }

    const data = await res.json();

    const videos = (data.videos || []).map((v: {
      id: number;
      url: string;
      image: string;
      duration: number;
      user: { name: string; url: string };
      video_files: { link: string; quality: string; file_type: string }[];
    }) => ({
      id: v.id,
      url: v.url,
      image: v.image,
      duration: v.duration,
      user: { name: v.user.name, url: v.user.url },
      // pick best download link
      downloadUrl:
        v.video_files.find(f => f.quality === "hd")?.link ||
        v.video_files.find(f => f.quality === "sd")?.link ||
        v.video_files[0]?.link,
    }));

    return NextResponse.json({ success: true, videos, total: data.total_results });
  } catch (err: unknown) {
    const msg = (err as { message?: string })?.message || "Pexels search failed";
    console.error("[pexels]", msg);
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}