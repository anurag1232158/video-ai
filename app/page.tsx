"use client";
import { useState } from "react";
import "../public/style.css"
import "../public/script.js"
export default function Home() {
  const [prompt, setPrompt] = useState("");
  const [minutes, setMinutes] = useState(5);
  const [videoUrl, setVideoUrl] = useState("");
  const [loading, setLoading] = useState(false);
  async function generate() {
    if (!prompt.trim()) return;
    setLoading(true);
    setVideoUrl("");
    try {
      const res = await fetch("/api/generate-video", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          script: prompt,
          minutes,
        }),
      });
      const data = await res.json();
      if (data.video) {
        setVideoUrl(data.video);
      } else {
        alert(data.error || "Error generating video");
      }
    } catch (err) {
      alert("Something went wrong");
    }
    setLoading(false);
  }

  return (
    <>
<div className="container py-4 bg-light">
  <div className="row g-4">

    {/* LEFT SIDE */}
    <div className="col-lg-6">
      <div className="card shadow-lg border-0 rounded-3 p-3">
        <div className="card-body">
          <h1 className="fw-bold text-danger text-center fs-5 mb-4"> Hello Team</h1>
          <div className="mb-3">
            <textarea value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder="Enter topic (e.g. AI kya hai)" className="form-control" rows={4}  />
          </div>
          <div className="mb-3">
            <select value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="form-select">
              <option value={3}>3 Minutes</option>
              <option value={5}>5 Minutes</option>
              <option value={8}>8 Minutes</option>
              <option value={10}>10 Minutes</option>
            </select>
          </div>
          <div className="d-grid">
            <button onClick={generate} className="btn btn-primary btn-sm" disabled={loading}>
             {loading ? (
             <> <span className="spinner-border spinner-border-sm me-2" role="status" />  Generating... </>
              ) : ( "Generate Now")}
            </button>
          </div>
        </div>
      </div>
    </div>

    {/* RIGHT SIDE */}
    <div className="col-lg-6">
      {videoUrl && (
        <div className="card shadow-lg border-0 rounded-3 p-3 h-100">
          <div className="card-body d-flex flex-column align-items-center justify-content-center">
            <h3 className="fw-semibold text-success mb-3"> ✅ Final Video Ready </h3>
            <video src={videoUrl} controls className="w-100 rounded-3 mb-3" style={{ maxHeight: "320px", objectFit: "cover" }}/>
            <a  href={videoUrl} download="video.mp4" className="btn btn-success btn-sm w-100">
             ⬇ Download Full Video
            </a>
          </div>
        </div>
      )}
    </div>
  </div>
</div>
</>
 );
}