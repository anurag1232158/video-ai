import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { spawnSync } from "child_process";

export async function POST(req: NextRequest) {
  const { script } = await req.json();

  const apiKey = process.env.PEXELS_API_KEY;
  if (!apiKey) {
    return NextResponse.json({ error: "PEXELS_API_KEY missing" }, { status: 500 });
  }

  const tempDir = path.join(process.cwd(), "temp");

  // साफ करो old files
  if (fs.existsSync(tempDir)) {
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
  fs.mkdirSync(tempDir);

  try {
    // 🔥 split topics (comma OR new line)
    const topics = script.split(/,|\n/).map((t: string) => t.trim()).filter(Boolean);

    let listFileContent = "";
    let clipIndex = 0;

    for (const topic of topics) {
      console.log("Searching for:", topic);

      const res = await fetch(
        `https://api.pexels.com/videos/search?query=${encodeURIComponent(topic)}&per_page=3`,
        {
          headers: { Authorization: apiKey },
        }
      );

      const data = await res.json();

      if (!data.videos || data.videos.length === 0) {
        console.log("No videos for:", topic);
        continue;
      }

      for (let i = 0; i < data.videos.length; i++) {
        const videoUrl = data.videos[i]?.video_files?.[0]?.link;

        if (!videoUrl) continue;

        const filePath = path.join(tempDir, `clip${clipIndex}.mp4`);

        console.log("Downloading:", videoUrl);

        const videoRes = await fetch(videoUrl);
        const buffer = Buffer.from(await videoRes.arrayBuffer());

        fs.writeFileSync(filePath, buffer);

        listFileContent += `file '${filePath.replace(/\\/g, "/")}'\n`;

        clipIndex++;
      }
    }

    if (clipIndex === 0) {
      throw new Error("No clips downloaded");
    }

    const listPath = path.join(tempDir, "list.txt");
    fs.writeFileSync(listPath, listFileContent);

    const outputPath = path.join(tempDir, "output.mp4");

    const ffmpegPath =
      "C:\\ffmpeg-8.1.1-essentials_build\\ffmpeg-8.1.1-essentials_build\\bin\\ffmpeg.exe";

    console.log("Merging videos...");

    const result = spawnSync(
      ffmpegPath,
      [
        "-f", "concat",
        "-safe", "0",
        "-i", listPath,
        "-c", "copy",
        outputPath,
      ],
      {
        stdio: "inherit", // 🔥 SHOW ERROR (IMPORTANT FOR DEBUG)
      }
    );

    if (result.status !== 0) {
      throw new Error("FFmpeg merge failed");
    }

    if (!fs.existsSync(outputPath)) {
      throw new Error("Output not created");
    }

    console.log("Video created successfully");

    return NextResponse.json({
      success: true,
      video: "/api/download-video",
    });

  } catch (err: any) {
    console.error("ERROR:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}