"use client";

import { useState, useEffect } from "react";

interface SlideData {
  title: string;
  layout: string;
  bullets?: string[];
  leftColumnTitle?: string;
  leftColumnContent?: string[];
  rightColumnTitle?: string;
  rightColumnContent?: string[];
  statNumber?: string;
  statLabel?: string;
  quoteText?: string;
  quoteAuthor?: string;
  notes: string;
}

interface SlideTheme {
  primaryColor: string;
  secondaryColor: string;
  textColor: string;
  backgroundColor: string;
}

interface PresentationData {
  theme: SlideTheme;
  slides: SlideData[];
}

const SAMPLE_TOPICS = [
  { text: "Future of Space Tourism", icon: "🚀" },
  { text: "Intro to Quantum Computing", icon: "💻" },
  { text: "Sustainable Coffee Farming", icon: "☕" },
  { text: "The Psychology of Habits", icon: "🧠" },
];

const STEPS = [
  "Analyzing your topic...",
  "Querying Gemini 2.5 Flash for slide outlines...",
  "Generating custom color palette...",
  "Building slide structures...",
  "Preparing preview...",
];

const LAYOUT_LABELS: Record<string, string> = {
  title: "Title Slide",
  bullets: "Bullet Points",
  two_column: "Two Column",
  stat_callout: "Stat Callout",
  quote: "Quote",
};

function SlidePreviewCard({ slide, index, theme }: { slide: SlideData; index: number; theme: SlideTheme }) {
  const isTitle = slide.layout === "title" || index === 0;
  const bg = isTitle ? theme.primaryColor : theme.backgroundColor;
  const titleColor = isTitle ? "#FFFFFF" : theme.primaryColor;
  const textColor = isTitle ? theme.secondaryColor : theme.textColor;

  return (
    <div
      className="rounded-xl border border-slate-700/50 overflow-hidden shadow-lg hover:shadow-xl transition-shadow duration-200 hover:scale-[1.01] group"
      style={{ aspectRatio: "16/9" }}
    >
      <div className="relative w-full h-full p-4 flex flex-col" style={{ backgroundColor: bg }}>
        {/* Slide number badge */}
        <div className="absolute top-2 right-2 bg-black/30 text-white text-[10px] px-1.5 py-0.5 rounded font-mono">
          {index + 1}
        </div>
        {/* Layout badge */}
        <div className="absolute top-2 left-2 text-[9px] px-1.5 py-0.5 rounded font-semibold uppercase tracking-wider"
          style={{ backgroundColor: theme.secondaryColor + "33", color: theme.secondaryColor }}>
          {LAYOUT_LABELS[slide.layout] || slide.layout}
        </div>

        {/* Slide Content */}
        <div className="flex-1 flex flex-col justify-center mt-4">
          <h3
            className="font-bold text-sm leading-tight mb-2 line-clamp-2"
            style={{ color: titleColor, textAlign: isTitle ? "center" : "left" }}
          >
            {slide.title}
          </h3>

          {slide.layout === "bullets" && slide.bullets && (
            <ul className="space-y-0.5 mt-1">
              {slide.bullets.slice(0, 4).map((b, i) => (
                <li key={i} className="text-[10px] leading-snug flex items-start gap-1" style={{ color: textColor }}>
                  <span className="mt-0.5">•</span>
                  <span className="line-clamp-1">{b}</span>
                </li>
              ))}
              {slide.bullets.length > 4 && (
                <li className="text-[9px] opacity-50" style={{ color: textColor }}>+{slide.bullets.length - 4} more...</li>
              )}
            </ul>
          )}

          {slide.layout === "two_column" && (
            <div className="grid grid-cols-2 gap-2 mt-1">
              <div>
                <p className="text-[9px] font-bold mb-0.5" style={{ color: theme.primaryColor }}>{slide.leftColumnTitle || "Left"}</p>
                {slide.leftColumnContent?.slice(0, 2).map((b, i) => (
                  <p key={i} className="text-[9px] leading-snug line-clamp-1" style={{ color: textColor }}>• {b}</p>
                ))}
              </div>
              <div>
                <p className="text-[9px] font-bold mb-0.5" style={{ color: theme.primaryColor }}>{slide.rightColumnTitle || "Right"}</p>
                {slide.rightColumnContent?.slice(0, 2).map((b, i) => (
                  <p key={i} className="text-[9px] leading-snug line-clamp-1" style={{ color: textColor }}>• {b}</p>
                ))}
              </div>
            </div>
          )}

          {slide.layout === "stat_callout" && (
            <div className="text-center mt-1">
              <p className="text-2xl font-extrabold" style={{ color: theme.secondaryColor }}>{slide.statNumber || "—"}</p>
              <p className="text-[10px] mt-0.5" style={{ color: textColor }}>{slide.statLabel || ""}</p>
            </div>
          )}

          {slide.layout === "quote" && (
            <div className="text-center mt-1 px-2">
              <p className="text-[10px] italic leading-snug line-clamp-3" style={{ color: theme.primaryColor }}>
                &ldquo;{slide.quoteText || "..."}&rdquo;
              </p>
              <p className="text-[9px] mt-1 font-semibold" style={{ color: textColor }}>— {slide.quoteAuthor || "Unknown"}</p>
            </div>
          )}

          {slide.layout === "title" && (
            <p className="text-[10px] text-center mt-1" style={{ color: theme.secondaryColor }}>
              {slide.statLabel || slide.notes?.split(".")[0] || ""}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const [topic, setTopic] = useState("");
  const [slideCount, setSlideCount] = useState(8);
  const [language, setLanguage] = useState("English");
  const [themePreset, setThemePreset] = useState("Professional Corporate");

  const [generating, setGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);

  // Preview state
  const [previewData, setPreviewData] = useState<PresentationData | null>(null);
  const [previewTopic, setPreviewTopic] = useState("");

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (generating) {
      interval = setInterval(() => {
        setCurrentStep((prev) => (prev < STEPS.length - 2 ? prev + 1 : prev));
      }, 2500);
    } else {
      setCurrentStep(0);
    }
    return () => clearInterval(interval);
  }, [generating]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) return;

    setGenerating(true);
    setError(null);
    setPreviewData(null);
    setCurrentStep(0);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim(), slideCount, language, themePreset }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to generate presentation.");
      }

      setCurrentStep(STEPS.length - 1);
      const data = await response.json();
      setPreviewData(data.presentationData);
      setPreviewTopic(topic.trim());
      setGenerating(false);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "An unexpected error occurred.");
      setGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!previewData) return;
    setDownloading(true);
    setError(null);

    try {
      const response = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ presentationData: previewData, topic: previewTopic }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || "Failed to download presentation.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = previewTopic.replace(/[^a-zA-Z0-9\s-_]/g, "").substring(0, 30) || "presentation";
      a.download = `${safeName}.pptx`;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { window.URL.revokeObjectURL(url); a.remove(); }, 1000);
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Download failed.");
    } finally {
      setDownloading(false);
    }
  };

  const handleNewPresentation = () => {
    setPreviewData(null);
    setPreviewTopic("");
    setError(null);
  };

  // ─── PREVIEW VIEW ───
  if (previewData) {
    return (
      <div className="relative min-h-screen bg-slate-950 text-slate-100 px-4 py-8 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-40 pointer-events-none" />

        <div className="relative z-10 max-w-5xl mx-auto">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="text-2xl font-bold text-white">Slide Preview</h2>
              <p className="text-slate-400 text-sm mt-1">
                Topic: <span className="text-indigo-400 font-medium">{previewTopic}</span>
                <span className="mx-2 text-slate-600">•</span>
                {previewData.slides.length} slides
              </p>
            </div>
            <div className="flex gap-3">
              <button onClick={handleNewPresentation}
                className="px-4 py-2.5 rounded-xl text-sm font-medium border border-slate-700 text-slate-300 hover:bg-slate-800 transition-colors cursor-pointer">
                ← New Topic
              </button>
              <button onClick={handleDownload} disabled={downloading}
                className="px-6 py-2.5 rounded-xl text-sm font-semibold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-60 flex items-center gap-2">
                {downloading ? (
                  <><div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" /> Building...</>
                ) : (
                  <><svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                  </svg> Download .pptx</>
                )}
              </button>
            </div>
          </div>

          {/* Theme Colors */}
          <div className="flex items-center gap-3 mb-6 p-3 bg-slate-900/60 border border-slate-800 rounded-xl">
            <span className="text-xs text-slate-500 font-medium uppercase tracking-wider">Theme:</span>
            {Object.entries(previewData.theme).map(([key, color]) => (
              <div key={key} className="flex items-center gap-1.5">
                <div className="w-5 h-5 rounded-md border border-slate-600" style={{ backgroundColor: color }} />
                <span className="text-[10px] text-slate-400">{key.replace("Color", "")}</span>
              </div>
            ))}
          </div>

          {/* Slide Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {previewData.slides.map((slide, idx) => (
              <SlidePreviewCard key={idx} slide={slide} index={idx} theme={previewData.theme} />
            ))}
          </div>

          {/* Bottom Download Bar */}
          <div className="mt-8 p-4 bg-slate-900/60 border border-slate-800 rounded-xl flex flex-col sm:flex-row items-center justify-between gap-4">
            <p className="text-slate-400 text-sm">
              Happy with the preview? Download your presentation as a <span className="text-white font-medium">.pptx</span> file.
            </p>
            <button onClick={handleDownload} disabled={downloading}
              className="px-6 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white shadow-lg shadow-emerald-500/20 transition-all cursor-pointer disabled:opacity-60 flex items-center gap-2">
              {downloading ? "Building..." : "⬇ Download .pptx"}
            </button>
          </div>

          {error && (
            <div className="mt-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-start gap-3">
              <span className="font-semibold">Error:</span>
              <span className="text-xs">{error}</span>
              <button onClick={() => setError(null)} className="ml-auto text-rose-400 hover:text-rose-300 text-xs">✕</button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // ─── FORM / GENERATING VIEW ───
  return (
    <div className="relative min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center px-4 py-12 overflow-hidden">
      <div className="absolute top-1/4 left-1/4 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 translate-x-1/2 translate-y-1/2 w-96 h-96 bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#0f172a_1px,transparent_1px),linear-gradient(to_bottom,#0f172a_1px,transparent_1px)] bg-[size:4rem_4rem] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)] opacity-40 pointer-events-none" />

      <main className="relative z-10 w-full max-w-2xl mx-auto flex flex-col items-center text-center">
        <div className="mb-6 flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-tr from-indigo-500 to-violet-500 shadow-lg shadow-indigo-500/25 ring-1 ring-white/10 animate-pulse">
          <svg className="w-8 h-8 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 12l3-3 3 3 4-4M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
          </svg>
        </div>

        <h1 className="text-4xl md:text-5xl font-extrabold tracking-tight bg-gradient-to-r from-white via-slate-100 to-indigo-300 bg-clip-text text-transparent mb-3">
          AI PowerPoint Generator
        </h1>
        <p className="text-slate-400 text-sm md:text-base mb-8 max-w-lg">
          Transform any idea into a structured, custom-themed PowerPoint presentation in seconds. Powered by <span className="text-indigo-400 font-semibold">Gemini 2.5 Flash</span> & <span className="text-indigo-400 font-semibold">pptxgenjs</span>.
        </p>

        <div className="w-full bg-slate-900/60 backdrop-blur-xl border border-slate-800 rounded-3xl p-6 md:p-8 shadow-2xl shadow-black/40">
          {!generating ? (
            <form onSubmit={handleGenerate} className="space-y-6">
              <div className="text-left space-y-2">
                <label htmlFor="topic-input" className="block text-xs font-semibold uppercase tracking-wider text-indigo-400">Presentation Topic</label>
                <input id="topic-input" type="text" required value={topic} onChange={(e) => setTopic(e.target.value)}
                  placeholder="e.g., The Future of Sustainable Agriculture..."
                  className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-4 py-3.5 text-slate-100 placeholder-slate-500 outline-none transition-all duration-200" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="text-left space-y-2">
                  <label htmlFor="slide-count" className="block text-xs font-semibold uppercase tracking-wider text-indigo-400">Slides Count</label>
                  <select id="slide-count" value={slideCount} onChange={(e) => setSlideCount(Number(e.target.value))}
                    className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-3 text-slate-100 outline-none transition-all duration-200 cursor-pointer text-xs">
                    <option value={5}>5 Slides (Quick)</option>
                    <option value={8}>8 Slides (Standard)</option>
                    <option value={10}>10 Slides (Detailed)</option>
                    <option value={12}>12 Slides (Comprehensive)</option>
                  </select>
                </div>
                <div className="text-left space-y-2">
                  <label htmlFor="language" className="block text-xs font-semibold uppercase tracking-wider text-indigo-400">Language</label>
                  <select id="language" value={language} onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-3 text-slate-100 outline-none transition-all duration-200 cursor-pointer text-xs">
                    <option value="English">English</option>
                    <option value="Bengali">Bengali (বাংলা)</option>
                    <option value="Spanish">Spanish (Español)</option>
                    <option value="French">French (Français)</option>
                    <option value="German">German (Deutsch)</option>
                    <option value="Chinese">Chinese (中文)</option>
                  </select>
                </div>
                <div className="text-left space-y-2">
                  <label htmlFor="theme-preset" className="block text-xs font-semibold uppercase tracking-wider text-indigo-400">Theme Vibe</label>
                  <select id="theme-preset" value={themePreset} onChange={(e) => setThemePreset(e.target.value)}
                    className="w-full bg-slate-950/80 border border-slate-800 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 rounded-xl px-3 py-3 text-slate-100 outline-none transition-all duration-200 cursor-pointer text-xs">
                    <option value="Professional Corporate">Corporate Blue</option>
                    <option value="Cyberpunk Neon">Cyberpunk Neon</option>
                    <option value="Warm Botanical">Sage Botanical</option>
                    <option value="Modern Minimalist">Modern Minimalist</option>
                    <option value="Vibrant Tech">Electric Indigo</option>
                  </select>
                </div>
              </div>

              <button type="submit" disabled={!topic.trim()}
                className="w-full py-4 px-6 rounded-xl font-semibold bg-gradient-to-r from-indigo-500 to-violet-600 hover:from-indigo-600 hover:to-violet-700 text-white shadow-lg shadow-indigo-500/20 active:scale-[0.99] transition-all duration-150 disabled:opacity-50 disabled:pointer-events-none disabled:shadow-none cursor-pointer flex items-center justify-center gap-2 text-sm">
                <span>Generate Presentation</span>
                <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </button>

              <div className="pt-4 border-t border-slate-800/80">
                <span className="block text-xs text-slate-500 font-medium mb-3 text-left">Or try a sample topic:</span>
                <div className="grid grid-cols-2 gap-2">
                  {SAMPLE_TOPICS.map((sample) => (
                    <button key={sample.text} type="button" onClick={() => setTopic(sample.text)}
                      className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-950/40 hover:bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-300 text-left text-xs transition-all duration-150 active:scale-[0.98]">
                      <span>{sample.icon}</span>
                      <span className="truncate">{sample.text}</span>
                    </button>
                  ))}
                </div>
              </div>
            </form>
          ) : (
            <div className="py-6 space-y-6">
              <div className="relative w-20 h-20 mx-auto">
                <div className="absolute inset-0 rounded-full border-4 border-slate-800" />
                <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin" />
              </div>
              <div className="space-y-2">
                <h3 className="text-lg font-bold text-indigo-300">Generating Presentation</h3>
                <p className="text-slate-400 text-xs">Please wait, this will take about 5-10 seconds.</p>
              </div>
              <div className="max-w-xs mx-auto text-left space-y-2.5 pt-4">
                {STEPS.map((step, idx) => {
                  const isCurrent = idx === currentStep;
                  const isCompleted = idx < currentStep;
                  return (
                    <div key={step} className={`flex items-center gap-2.5 text-xs transition-opacity duration-300 ${isCurrent ? "text-indigo-400 font-semibold opacity-100" : isCompleted ? "text-emerald-400 opacity-60" : "text-slate-600 opacity-40"}`}>
                      <div className="flex-shrink-0">
                        {isCompleted ? (
                          <svg className="w-4 h-4 text-emerald-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        ) : isCurrent ? (
                          <div className="w-4 h-4 rounded-full border-2 border-indigo-400 border-t-transparent animate-spin" />
                        ) : (
                          <div className="w-4 h-4 rounded-full border-2 border-slate-800" />
                        )}
                      </div>
                      <span className="truncate">{step}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div className="mt-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-start gap-3 text-left">
              <div className="flex-1">
                <span className="font-semibold block mb-0.5">Generation Failed</span>
                <span className="text-xs text-rose-400/90">{error}</span>
              </div>
              <button onClick={() => setError(null)} className="text-rose-400 hover:text-rose-300">✕</button>
            </div>
          )}
        </div>
      </main>

      <footer className="mt-8 text-slate-600 text-xs z-10">
        Created with Next.js, Gemini 2.5 Flash & pptxgenjs. Low dependency, Vercel-ready.
      </footer>
    </div>
  );
}
