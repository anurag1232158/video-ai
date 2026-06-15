"use client";
import { useState, useRef } from "react";

type GenStatus = "idle" | "scripting" | "fetching" | "done" | "error";

const STYLES   = ["Cinematic", "Documentary", "Anime", "Realistic", "Nature"];
const LANGS    = ["Hinglish 🇮🇳", "Hindi हिं", "English 🇬🇧"];

export default function VidAIPro() {
  const [topic,     setTopic]     = useState("");
  const [lang,      setLang]      = useState("Hinglish 🇮🇳");
  const [style,     setStyle]     = useState("Cinematic");
  const [duration,  setDuration]  = useState("5");
  const [aspect,    setAspect]    = useState("16:9");

  const [status,    setStatus]    = useState<GenStatus>("idle");
  const [progress,  setProgress]  = useState(0);
  const [stepMsg,   setStepMsg]   = useState("");

  // results
  const [clips,     setClips]     = useState<string[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [narration, setNarration] = useState("");
  const [scenes,    setScenes]    = useState<string[]>([]);
  const [error,     setError]     = useState("");
  const [voiceLoading, setVoiceLoading] = useState(false);
  const [voiceError,   setVoiceError]   = useState("");
  const audioRef = useRef<HTMLAudioElement | null>(null);

  async function generateVoice() {
    if (!narration || voiceLoading) return;
    setVoiceLoading(true);
    setVoiceError("");
    try {
      const res = await fetch("/api/generate-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: narration, lang }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Voice generation failed");

      const audioSrc = `data:audio/mp3;base64,${data.audio}`;
      if (audioRef.current) {
        audioRef.current.src = audioSrc;
        audioRef.current.play();
      }
    } catch (e: unknown) {
      setVoiceError(e instanceof Error ? e.message : "Voice generation failed");
    } finally {
      setVoiceLoading(false);
    }
  }

  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function animateProgress(from: number, to: number, ms: number) {
    if (progressRef.current) clearInterval(progressRef.current);
    const steps = 40, stepTime = ms / steps, inc = (to - from) / steps;
    let cur = from;
    progressRef.current = setInterval(() => {
      cur += inc;
      if (cur >= to) { cur = to; clearInterval(progressRef.current!); }
      setProgress(Math.round(cur));
    }, stepTime);
  }

  async function generate() {
    if (!topic.trim() || status !== "idle") return;
    setStatus("scripting");
    setError(""); setClips([]); setNarration(""); setScenes([]);
    setStepMsg("Groq AI script taiyar kar raha hai...");
    animateProgress(0, 35, 3000);

    try {
      setStatus("fetching");
      setStepMsg("Pexels se videos dhundh raha hai...");
      animateProgress(35, 90, 8000);

      const res = await fetch("/api/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ script: topic, lang, style, duration, aspect }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Failed");

      animateProgress(90, 100, 800);
      setTimeout(() => {
        setClips(data.clips || [data.video]);
        setNarration(data.narration || "");
        setScenes(data.scenes || []);
        setActiveIdx(0);
        setStatus("done");
        setStepMsg("Video ready! 🎉");
      }, 900);

    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed");
      setStatus("error");
      if (progressRef.current) clearInterval(progressRef.current);
    }
  }

  function reset() {
    setStatus("idle"); setProgress(0);
    setClips([]); setNarration(""); setScenes([]); setError(""); setStepMsg("");
    if (progressRef.current) clearInterval(progressRef.current);
  }

  const isGenerating = status === "scripting" || status === "fetching";
  const isDone = status === "done" && clips.length > 0;

  return (
    <div className="root">
      <div className="bg-grid" />
      <div className="bg-glow" />

      {/* TOPBAR */}
      <header className="topbar">
        <div className="logo">
          <span className="logo-icon">⬡</span>
          <span className="logo-text">VidAI<span className="logo-pro">Free</span></span>
        </div>
        <div className="free-badge">✓ 100% FREE — Groq + Pexels</div>
        {isDone && clips[activeIdx] && (
          <a className="dl-btn" href={`/api/download-clip?url=${encodeURIComponent(clips[activeIdx])}&scene=${activeIdx + 1}&aspect=${aspect}`} download={`scene-${activeIdx + 1}-${aspect.replace(":","x")}.mp4`}>
            ⬇ Download Scene {activeIdx + 1}
          </a>
        )}
      </header>

      {/* BODY */}
      <div className="body">

        {/* LEFT — Controls */}
        <aside className="ctrl">

          <div className="field">
            <label className="lbl">Topic / Prompt</label>
            <div className="ta-wrap">
              <textarea
                className="ta"
                value={topic}
                onChange={e => setTopic(e.target.value)}
                placeholder={"Koi bhi topic likho...\nExample: AI ka future\nCricket world cup\nHealth tips for students"}
                rows={5}
                maxLength={500}
                disabled={isGenerating}
              />
              <span className="char">{500 - topic.length}</span>
            </div>
          </div>

          <div className="field">
            <label className="lbl">Language</label>
            <div className="pills">
              {LANGS.map(l => (
                <button key={l} className={`pill${lang === l ? " on" : ""}`}
                  onClick={() => setLang(l)} disabled={isGenerating}>{l}</button>
              ))}
            </div>
          </div>

          <div className="field">
            <label className="lbl">Style</label>
            <div className="pills wrap">
              {STYLES.map(s => (
                <button key={s} className={`pill${style === s ? " on" : ""}`}
                  onClick={() => setStyle(s)} disabled={isGenerating}>{s}</button>
              ))}
            </div>
          </div>

          <div className="row2">
            <div className="field">
              <label className="lbl">Duration</label>
              <select className="sel" value={duration} onChange={e => setDuration(e.target.value)} disabled={isGenerating}>
                <option value="5">5 sec</option>
                <option value="10">10 sec</option>
              </select>
            </div>
            <div className="field">
              <label className="lbl">Aspect</label>
              <select className="sel" value={aspect} onChange={e => setAspect(e.target.value)} disabled={isGenerating}>
                <option value="16:9">16:9</option>
                <option value="9:16">9:16</option>
                <option value="1:1">1:1</option>
              </select>
            </div>
          </div>

          <button className={`create-btn${isGenerating ? " loading" : ""}`}
            onClick={generate} disabled={!topic.trim() || isGenerating}>
            {isGenerating
              ? <><span className="spin" />{stepMsg}</>
              : <><span className="tri">▶</span> Create Free Video</>
            }
          </button>

          {error && (
            <div className="err">
              ⚠ {error}
              <button onClick={reset} className="err-x">✕</button>
            </div>
          )}

          {/* How it works */}
          <div className="how">
            <div className="how-title">⚡ Kaise kaam karta hai?</div>
            <div className="how-step"><span className="how-n">1</span><span><b>Groq AI</b> (FREE) scene keywords generate karta hai</span></div>
            <div className="how-step"><span className="how-n">2</span><span><b>Pexels</b> (FREE) matching HD videos dhundta hai</span></div>
            <div className="how-step"><span className="how-n">3</span><span>4 video clips + narration script milta hai</span></div>
            <div className="how-step"><span className="how-n">4</span><span>Download karo — bilkul FREE!</span></div>
          </div>
        </aside>

        {/* CENTER — Preview */}
        <main className="preview">

          {/* Video player card */}
          <div className={`player-card${aspect === "9:16" ? " portrait" : aspect === "1:1" ? " square" : ""}`}>

            {isGenerating && (
              <div className="gen-overlay">
                <div className="ring-wrap">
                  <svg viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="44" className="ring-bg" />
                    <circle cx="50" cy="50" r="44" className="ring-fg"
                      style={{ strokeDashoffset: 276.46 - (276.46 * progress / 100) }} />
                  </svg>
                  <span className="ring-pct">{progress}%</span>
                </div>
                <div className="gen-msg">{stepMsg}</div>
                <div className="gen-sub">Groq + Pexels = FREE generation...</div>
                <div className="dots"><span /><span /><span /></div>
              </div>
            )}

            {isDone && clips[activeIdx] ? (
              <video key={clips[activeIdx]} src={clips[activeIdx]}
                controls autoPlay loop={false} playsInline className="vid"
                onEnded={() => setActiveIdx(i => (i + 1) % clips.length)} />
            ) : !isGenerating ? (
              <div className="ph">
                <div className="ph-icon">🎬</div>
                <div className="ph-title">Video yahaan dikhega</div>
                <div className="ph-sub">Topic likho aur FREE video create karo</div>
                <div className="ph-tags">
                  <span>Groq AI</span><span>+</span><span>Pexels HD</span><span>=</span><span>FREE ✓</span>
                </div>
              </div>
            ) : null}

            {isGenerating && (
              <div className="prog-bar">
                <div className="prog-fill" style={{ width: `${progress}%` }} />
              </div>
            )}
          </div>

          {/* Scene clips carousel */}
          {isDone && clips.length > 1 && (
            <div className="clips-row">
              {clips.map((c, i) => (
                <button key={i} className={`clip-thumb${activeIdx === i ? " active" : ""}${aspect === "9:16" ? " portrait" : aspect === "1:1" ? " square" : ""}`}
                  onClick={() => setActiveIdx(i)}>
                  <video src={c} muted className="clip-vid" />
                  <span className="clip-lbl">Scene {i + 1}</span>
                  {scenes[i] && <span className="clip-kw">{scenes[i]}</span>}
                </button>
              ))}
            </div>
          )}

          {/* Narration */}
          {isDone && narration && (
            <div className="narration-box">
              <div className="nar-header">
                <span className="nar-tag">📝 AI Narration Script</span>
                <div style={{ display: "flex", gap: "8px" }}>
                  <button className="nar-copy" onClick={() => navigator.clipboard.writeText(narration)}>
                    Copy 📋
                  </button>
                  <button className="nar-copy" onClick={generateVoice} disabled={voiceLoading}>
                    {voiceLoading ? "⏳ Generating..." : "🔊 Generate Voice"}
                  </button>
                </div>
              </div>
              <p className="nar-text">{narration}</p>
              {voiceError && <p style={{ color: "#fca5a5", fontSize: "0.8rem", marginTop: "8px" }}>⚠ {voiceError}</p>}
              <audio ref={audioRef} controls style={{ width: "100%", marginTop: "10px" }} />
            </div>
          )}

          {/* Done actions */}
          {isDone && (
            <div className="done-row">
              <a href={`/api/download-clip?url=${encodeURIComponent(clips[activeIdx])}&scene=${activeIdx + 1}&aspect=${aspect}`}
                download={`scene-${activeIdx + 1}-${aspect.replace(":","x")}.mp4`} className="act primary">
                ⬇ Download Scene {activeIdx + 1}
              </a>
              <button className="act ghost" onClick={reset}>↺ Naya Video</button>
            </div>
          )}
        </main>
      </div>

      <Styles />
    </div>
  );
}

function Styles() {
  return (
    <style>{`
      @import url('https://fonts.googleapis.com/css2?family=Rajdhani:wght@500;600;700&family=Barlow:wght@300;400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');

      *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

      .root { min-height: 100vh; background: #07080d; color: #e0e2ee; font-family: 'Barlow', sans-serif; position: relative; overflow: hidden; }

      .bg-grid {
        position: fixed; inset: 0; z-index: 0; pointer-events: none;
        background-image: linear-gradient(rgba(0,200,120,0.025) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,200,120,0.025) 1px, transparent 1px);
        background-size: 40px 40px;
      }
      .bg-glow { position: fixed; top: -150px; left: 50%; transform: translateX(-50%); width: 700px; height: 350px; z-index: 0; pointer-events: none; background: radial-gradient(ellipse, rgba(0,180,80,0.07) 0%, transparent 70%); }

      /* Topbar */
      .topbar { position: relative; z-index: 10; display: flex; align-items: center; gap: 1.25rem; height: 52px; padding: 0 1.5rem; background: rgba(7,8,13,0.95); border-bottom: 1px solid rgba(0,200,120,0.1); backdrop-filter: blur(12px); }
      .logo { display: flex; align-items: center; gap: 8px; }
      .logo-icon { font-size: 1.4rem; color: #00c878; }
      .logo-text { font-family: 'Rajdhani', sans-serif; font-size: 1.2rem; font-weight: 700; letter-spacing: 0.05em; }
      .logo-pro { color: #00c878; }
      .free-badge { font-size: 11px; font-family: 'JetBrains Mono', monospace; background: rgba(0,200,120,0.1); border: 1px solid rgba(0,200,120,0.3); border-radius: 20px; padding: 3px 12px; color: #00c878; letter-spacing: 0.05em; }
      .dl-btn { margin-left: auto; padding: 6px 18px; background: linear-gradient(135deg,#007a40,#00c878); border: none; border-radius: 8px; color: #fff; font-family: 'Barlow', sans-serif; font-size: 0.82rem; font-weight: 600; cursor: pointer; text-decoration: none; }

      /* Body */
      .body { position: relative; z-index: 1; display: flex; height: calc(100vh - 52px); }

      /* Controls */
      .ctrl { width: 290px; flex-shrink: 0; background: rgba(8,10,16,0.97); border-right: 1px solid rgba(0,200,120,0.08); padding: 1.25rem; overflow-y: auto; display: flex; flex-direction: column; gap: 1.2rem; }

      .field { display: flex; flex-direction: column; gap: 6px; }
      .lbl { font-size: 10px; font-family: 'JetBrains Mono', monospace; letter-spacing: 0.12em; text-transform: uppercase; color: #2e4035; }

      .ta-wrap { position: relative; }
      .ta { width: 100%; background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 10px; padding: 10px 10px 22px; color: #e0e2ee; font-family: 'Barlow', sans-serif; font-size: 0.88rem; line-height: 1.55; resize: none; outline: none; transition: border-color 0.15s; }
      .ta:focus { border-color: rgba(0,200,120,0.4); }
      .ta::placeholder { color: #1e2e26; }
      .ta:disabled { opacity: 0.4; cursor: not-allowed; }
      .char { position: absolute; bottom: 7px; right: 10px; font-size: 10px; font-family: 'JetBrains Mono', monospace; color: #2e4035; }

      .pills { display: flex; gap: 6px; flex-wrap: wrap; }
      .pills.wrap { flex-wrap: wrap; }
      .pill { padding: 5px 12px; border-radius: 20px; background: rgba(255,255,255,0.03); border: 1px solid rgba(255,255,255,0.07); font-family: 'Barlow', sans-serif; font-size: 0.78rem; font-weight: 500; color: #4a5a50; cursor: pointer; transition: all 0.15s; }
      .pill:hover:not(:disabled) { border-color: rgba(0,200,120,0.3); color: #a0b8a8; }
      .pill.on { background: rgba(0,200,120,0.1); border-color: rgba(0,200,120,0.45); color: #00c878; }
      .pill:disabled { opacity: 0.35; cursor: not-allowed; }

      .row2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
      .sel { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.07); border-radius: 8px; padding: 7px 8px; color: #e0e2ee; font-family: 'Barlow', sans-serif; font-size: 0.82rem; outline: none; width: 100%; cursor: pointer; }
      .sel:disabled { opacity: 0.4; }

      .create-btn { width: 100%; padding: 13px; background: linear-gradient(135deg,#006630,#00c878); border: none; border-radius: 12px; color: #fff; font-family: 'Rajdhani', sans-serif; font-size: 1.05rem; font-weight: 700; letter-spacing: 0.05em; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 10px; transition: all 0.2s; }
      .create-btn:hover:not(:disabled) { background: linear-gradient(135deg,#007a3d,#00e888); transform: translateY(-1px); }
      .create-btn:disabled { opacity: 0.3; cursor: not-allowed; transform: none; }
      .create-btn.loading { background: linear-gradient(135deg,#003d1f,#007a40); }
      .tri { font-size: 0.85rem; }

      .spin { width: 15px; height: 15px; border: 2px solid rgba(255,255,255,0.2); border-top-color: #fff; border-radius: 50%; animation: spin 0.6s linear infinite; display: inline-block; flex-shrink: 0; }
      @keyframes spin { to { transform: rotate(360deg); } }

      .err { background: rgba(239,68,68,0.08); border: 1px solid rgba(239,68,68,0.2); border-radius: 9px; padding: 9px 12px; font-size: 0.82rem; color: #fca5a5; font-family: 'JetBrains Mono', monospace; display: flex; align-items: flex-start; gap: 8px; }
      .err-x { margin-left: auto; background: none; border: none; color: #fca5a5; cursor: pointer; flex-shrink: 0; }

      /* How it works */
      .how { background: rgba(0,200,120,0.04); border: 1px solid rgba(0,200,120,0.1); border-radius: 12px; padding: 1rem; display: flex; flex-direction: column; gap: 8px; margin-top: auto; }
      .how-title { font-family: 'Rajdhani', sans-serif; font-size: 0.9rem; font-weight: 700; color: #00c878; letter-spacing: 0.05em; margin-bottom: 4px; }
      .how-step { display: flex; gap: 8px; align-items: flex-start; font-size: 0.78rem; color: #4a6a52; line-height: 1.4; }
      .how-n { width: 18px; height: 18px; border-radius: 50%; background: rgba(0,200,120,0.15); color: #00c878; font-size: 10px; font-family: 'JetBrains Mono', monospace; display: flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }

      /* Preview */
      .preview { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 1.5rem; gap: 1rem; overflow-y: auto; }

      .player-card { position: relative; width: 100%; max-width: 760px; aspect-ratio: 16/9; background: #000; border-radius: 16px; overflow: hidden; border: 1px solid rgba(0,200,120,0.12); box-shadow: 0 0 60px rgba(0,180,80,0.08); flex-shrink: 0; }
      .player-card.portrait { max-width: 340px; aspect-ratio: 9/16; }
      .player-card.square { max-width: 500px; aspect-ratio: 1; }
      .vid { width: 100%; height: 100%; object-fit: contain; display: block; }
      .player-card.portrait .vid { object-fit: cover; }

      /* Placeholder */
      .ph { width: 100%; height: 100%; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 10px; background: repeating-linear-gradient(-45deg, rgba(255,255,255,0.015) 0px, rgba(255,255,255,0.015) 1px, transparent 1px, transparent 12px); }
      .ph-icon { font-size: 3.5rem; opacity: 0.2; }
      .ph-title { font-family: 'Rajdhani', sans-serif; font-size: 1.3rem; font-weight: 600; color: #2a4030; }
      .ph-sub { font-size: 0.82rem; color: #1a2e20; }
      .ph-tags { display: flex; gap: 8px; align-items: center; margin-top: 8px; }
      .ph-tags span { font-size: 11px; font-family: 'JetBrains Mono', monospace; color: #00c878; opacity: 0.5; }

      /* Gen overlay */
      .gen-overlay { position: absolute; inset: 0; z-index: 5; background: rgba(7,8,13,0.88); display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 16px; backdrop-filter: blur(6px); }
      .ring-wrap { position: relative; width: 110px; height: 110px; }
      .ring-wrap svg { width: 100%; height: 100%; transform: rotate(-90deg); }
      .ring-bg { fill: none; stroke: rgba(255,255,255,0.05); stroke-width: 8; }
      .ring-fg { fill: none; stroke: #00c878; stroke-width: 8; stroke-dasharray: 276.46; stroke-linecap: round; transition: stroke-dashoffset 0.5s ease; }
      .ring-pct { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-family: 'Rajdhani', sans-serif; font-size: 1.6rem; font-weight: 700; color: #00c878; }
      .gen-msg { font-family: 'Rajdhani', sans-serif; font-size: 1.1rem; font-weight: 600; color: #e0e2ee; }
      .gen-sub { font-size: 0.78rem; color: #2e4035; font-family: 'JetBrains Mono', monospace; }
      .dots { display: flex; gap: 6px; }
      .dots span { width: 6px; height: 6px; border-radius: 50%; background: #00c878; opacity: 0.3; animation: dp 1.2s ease-in-out infinite; }
      .dots span:nth-child(2) { animation-delay: 0.2s; }
      .dots span:nth-child(3) { animation-delay: 0.4s; }
      @keyframes dp { 0%,80%,100% { opacity: 0.2; transform: scale(0.8); } 40% { opacity: 1; transform: scale(1); } }

      .prog-bar { position: absolute; bottom: 0; left: 0; right: 0; height: 3px; background: rgba(0,200,120,0.1); }
      .prog-fill { height: 100%; background: linear-gradient(90deg, #006630, #00c878); transition: width 0.5s ease; }

      /* Clips carousel */
      .clips-row { display: flex; gap: 10px; width: 100%; max-width: 760px; overflow-x: auto; padding: 4px 0; }
      .clip-thumb { position: relative; flex-shrink: 0; width: 160px; border-radius: 10px; overflow: hidden; border: 2px solid rgba(255,255,255,0.07); background: #000; cursor: pointer; padding: 0; transition: border-color 0.15s; }
      .clip-thumb.active { border-color: #00c878; }
      .clip-thumb.portrait { width: 90px; }
      .clip-thumb.square { width: 110px; }
      .clip-vid { width: 100%; aspect-ratio: 16/9; object-fit: cover; display: block; }
      .clip-thumb.portrait .clip-vid { aspect-ratio: 9/16; }
      .clip-thumb.square .clip-vid { aspect-ratio: 1; }
      .clip-lbl { position: absolute; top: 5px; left: 7px; font-size: 10px; font-family: 'JetBrains Mono', monospace; background: rgba(0,0,0,0.7); color: #00c878; padding: 2px 7px; border-radius: 4px; }
      .clip-kw { position: absolute; bottom: 0; left: 0; right: 0; font-size: 9px; font-family: 'JetBrains Mono', monospace; background: rgba(0,0,0,0.8); color: #a0b0a8; padding: 4px 7px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

      /* Narration box */
      .narration-box { width: 100%; max-width: 760px; background: rgba(0,200,120,0.05); border: 1px solid rgba(0,200,120,0.15); border-radius: 14px; padding: 1.1rem; }
      .nar-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; }
      .nar-tag { font-size: 11px; font-family: 'JetBrains Mono', monospace; color: #00c878; letter-spacing: 0.05em; }
      .nar-copy { background: rgba(0,200,120,0.1); border: 1px solid rgba(0,200,120,0.25); border-radius: 6px; padding: 3px 10px; color: #00c878; font-size: 11px; cursor: pointer; transition: background 0.15s; }
      .nar-copy:hover { background: rgba(0,200,120,0.2); }
      .nar-text { font-size: 0.88rem; line-height: 1.65; color: #8aaa90; font-family: 'Barlow', sans-serif; }

      /* Done actions */
      .done-row { display: flex; gap: 10px; }
      .act { padding: 10px 28px; border-radius: 10px; font-family: 'Barlow', sans-serif; font-size: 0.9rem; font-weight: 600; cursor: pointer; text-decoration: none; transition: all 0.15s; }
      .act.primary { background: linear-gradient(135deg,#006630,#00c878); border: none; color: #fff; }
      .act.primary:hover { background: linear-gradient(135deg,#007a3d,#00e888); }
      .act.ghost { background: rgba(255,255,255,0.04); border: 1px solid rgba(255,255,255,0.1); color: #6a7a70; }
      .act.ghost:hover { background: rgba(255,255,255,0.08); color: #a0b0a8; }

      ::-webkit-scrollbar { width: 4px; height: 4px; }
      ::-webkit-scrollbar-track { background: transparent; }
      ::-webkit-scrollbar-thumb { background: rgba(0,200,120,0.2); border-radius: 4px; }
    `}</style>
  );
}