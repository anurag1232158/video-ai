import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const videoUrl = searchParams.get("url");
  const scene = searchParams.get("scene") || "1";
  const aspect = (searchParams.get("aspect") || "16x9").replace(":", "x");

  if (!videoUrl) {  return NextResponse.json({ error: "Missing url param" }, { status: 400 });}
  if (!videoUrl.includes("pexels.com")) {  return NextResponse.json({ error: "Invalid video source" }, { status: 400 });}
  try { const res = await fetch(videoUrl);
  if (!res.ok || !res.body) {    return NextResponse.json({ error: "Failed to fetch video" }, { status: 502 });}
  const contentLength = res.headers.get("content-length");
  return new NextResponse(res.body, {
  headers: { "Content-Type": "video/mp4", ...(contentLength ? { "Content-Length": contentLength } : {}),  "Content-Disposition": `attachment; filename="scene-${scene}-${aspect}.mp4"`, },});
  } catch (err) { console.error("[download-proxy]", err);
  return NextResponse.json({ error: "Download failed" }, { status: 500 });
  }
  
}
