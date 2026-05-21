'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useAfrobeatSynth, Track } from '../hooks/useAfrobeatSynth';

// Structured lyrics format matching the backend schema
interface Lyrics {
  title: string;
  verse1: string[];
  preChorus: string[];
  chorus: string[];
  verse2: string[];
  outro: string[];
}

// Initial mock-up lyrics to display before generation
const INITIAL_LYRICS: Lyrics = {
  title: "Vibration of the Free Souls",
  verse1: [
    "Drums are beating, the people are wake o",
    "Under the tropical sun we stand strong",
    "Every division we make sure we break o",
    "This is where all of our spirits belong",
    "Hold my hand, feel the rhythm of pride",
    "In this democracy, we stand side by side"
  ],
  preChorus: [
    "Listen to the shekere sound o",
    "Freedom is growing on this solid ground",
    "One people, one rhythm, one call!"
  ],
  chorus: [
    "Soro Soke! Make we speak out with power!",
    "Unity and love, this is our finest hour!",
    "No shaking, no worry, we are standing tall o!",
    "True democracy go shelter us all!",
    "One love, one nation, we go carry the light!",
    "Our democratic resolve is shining so bright!"
  ],
  verse2: [
    "From the delta waters to the hills of the north",
    "Our diverse colors are shining so bright",
    "We are stepping forward, we are marching forth",
    "We hold the future, we have seen the light",
    "Our vote is our power, our voice is our drum",
    "The victory of peace has finally come"
  ],
  outro: [
    "No shaking o, we stand as one!",
    "A brand new day has finally begun!",
    "One love, one resolve, forever and ever!"
  ]
};

export default function FnbSongGenerator() {
  // Theme Weights States
  const [love, setLove] = useState(50);
  const [unity, setUnity] = useState(50);
  const [resolve, setResolve] = useState(60);

  // Generated Lyrics State
  const [lyrics, setLyrics] = useState<Lyrics>(INITIAL_LYRICS);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationTip, setGenerationTip] = useState("");

  // Rhythmic/Bar state to handle the Lyric Sync
  const [barCount, setBarCount] = useState(0);
  const [activeSection, setActiveSection] = useState<'verse1' | 'preChorus' | 'chorus' | 'verse2' | 'outro'>('verse1');

  // Initialize Synth Hook
  const {
    isPlaying,
    bpm,
    setBpm,
    currentStep,
    masterVolume,
    setMasterVolume,
    tracks,
    analyser,
    togglePlay,
    triggerManualSound,
    togglePad,
    toggleMute,
    toggleSolo,
    setTrackVolume
  } = useAfrobeatSynth(love, unity, resolve);

  // Visualizer Canvas Ref
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Sound Proverb loading text cycles
  const pidginProverbs = [
    "Na slow-slow drum dey make dance sweet o...",
    "When shekere shake, the truth go speak...",
    "Polyrhythm is the unity of many drums...",
    "Soro Soke! Speak out, no shaking...",
    "One love, one national resolve, let the bass drop..."
  ];

  // Increment bar counter on step wrap-around (step 15 -> step 0)
  const prevStepRef = useRef(currentStep);
  useEffect(() => {
    if (prevStepRef.current === 15 && currentStep === 0) {
      setBarCount(prev => prev + 1);
    }
    prevStepRef.current = currentStep;
  }, [currentStep]);

  // Reset bar count when playback stops
  useEffect(() => {
    if (!isPlaying) {
      setBarCount(0);
      setActiveSection('verse1');
    }
  }, [isPlaying]);

  // Text-to-Rhythm Section Highlight logic based on current Bar Count
  // Loop is 8 bars total, cycling back:
  // Bars 0-1 (32 beats/steps): Verse 1
  // Bar 2 (16 beats/steps): Pre-Chorus
  // Bars 3-4 (32 beats/steps): Chorus
  // Bars 5-6 (32 beats/steps): Verse 2
  // Bar 7 (16 beats/steps): Outro
  useEffect(() => {
    if (isPlaying) {
      const currentBar = barCount % 8;
      if (currentBar === 0 || currentBar === 1) {
        setActiveSection('verse1');
      } else if (currentBar === 2) {
        setActiveSection('preChorus');
      } else if (currentBar === 3 || currentBar === 4) {
        setActiveSection('chorus');
      } else if (currentBar === 5 || currentBar === 6) {
        setActiveSection('verse2');
      } else if (currentBar === 7) {
        setActiveSection('outro');
      }
    }
  }, [barCount, isPlaying]);

  // AI Lyrics Fetch
  const handleGenerateLyrics = async () => {
    setIsGenerating(true);
    let tipIndex = 0;
    setGenerationTip(pidginProverbs[0]);
    
    // Proverb cycler
    const timer = setInterval(() => {
      tipIndex = (tipIndex + 1) % pidginProverbs.length;
      setGenerationTip(pidginProverbs[tipIndex]);
    }, 2000);

    try {
      const response = await fetch('/api/generate-lyrics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ love, unity, resolve }),
      });

      if (!response.ok) throw new Error('Generation failed');

      const data = await response.json();
      if (data && data.title) {
        setLyrics(data);
      }
    } catch (error) {
      console.error("AI Generation Error:", error);
    } finally {
      clearInterval(timer);
      setIsGenerating(false);
    }
  };

  // -------------------------------------------------------------
  // ANALYSER CANVAS WAVEFORM RENDER LOOP
  // -------------------------------------------------------------
  useEffect(() => {
    let animationFrameId: number;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // High resolution display support
    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    const bufferLength = analyser ? analyser.frequencyBinCount : 128;
    const dataArray = new Uint8Array(bufferLength);

    const draw = () => {
      animationFrameId = requestAnimationFrame(draw);
      
      const width = rect.width;
      const height = rect.height;

      // Dark background gradient clearing
      ctx.fillStyle = '#090503'; // Warm stone black
      ctx.fillRect(0, 0, width, height);

      // Draw beautiful dynamic background grids
      ctx.strokeStyle = 'rgba(120, 113, 108, 0.05)';
      ctx.lineWidth = 1;
      for (let i = 0; i < width; i += 30) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, height);
        ctx.stroke();
      }
      for (let i = 0; i < height; i += 20) {
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(width, i);
        ctx.stroke();
      }

      if (analyser && isPlaying) {
        analyser.getByteTimeDomainData(dataArray);

        // Draw glowing golden & emerald wave lines
        ctx.lineWidth = 3;
        ctx.shadowBlur = 10;
        
        // Double wave design for high fidelity premium visuals
        // Wave 1: Warm copper gold
        ctx.strokeStyle = '#f59e0b';
        ctx.shadowColor = '#f59e0b';
        ctx.beginPath();

        const sliceWidth = width / bufferLength;
        let x = 0;

        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * height) / 2;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }
        ctx.lineTo(width, height / 2);
        ctx.stroke();

        // Wave 2: Emerald Green (Offset to create a double-layered hologram effect)
        ctx.strokeStyle = '#10b981';
        ctx.shadowColor = '#10b981';
        ctx.lineWidth = 1.5;
        ctx.beginPath();

        x = 0;
        for (let i = 0; i < bufferLength; i++) {
          const v = dataArray[i] / 128.0;
          const y = (v * height) / 2 + Math.sin(i * 0.15) * (isPlaying ? 4 : 0); // Adding subtle micro ripples

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
          x += sliceWidth;
        }
        ctx.lineTo(width, height / 2);
        ctx.stroke();
        
        ctx.shadowBlur = 0; // Reset shadow
      } else {
        // Draw steady state horizon line
        ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }
    };

    draw();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [analyser, isPlaying]);

  // Helper check: is downbeat (kick active on downbeats)
  const isDownbeat = currentStep === 0 || currentStep === 4 || currentStep === 8 || currentStep === 12;

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col items-center justify-between pb-8 select-none font-sans overflow-x-hidden relative">
      {/* Background glowing blurred dynamic shapes */}
      <div className="absolute top-10 left-10 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-10 right-10 w-[450px] h-[450px] bg-emerald-500/5 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute top-[40%] right-[20%] w-80 h-80 bg-red-500/5 rounded-full blur-3xl pointer-events-none"></div>

      {/* Main Header */}
      <header className="w-full max-w-7xl px-6 pt-6 flex flex-col md:flex-row justify-between items-center z-10 border-b border-stone-800/40 pb-4">
        <div className="text-center md:text-left mb-4 md:mb-0">
          <div className="flex items-center justify-center md:justify-start space-x-2">
            <span className="text-2xl px-2 py-0.5 rounded font-black bg-gradient-to-r from-amber-500 via-orange-600 to-emerald-500 text-stone-950">
              FNB
            </span>
            <h1 className="text-3xl font-extrabold uppercase tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-amber-400 via-orange-400 to-emerald-400">
              Song Generator
            </h1>
          </div>
          <p className="text-sm text-stone-400 font-medium tracking-wide mt-1">
            Afrobeat Synthesizer & Anthems of Love, Unity, and Democratic Resolve
          </p>
        </div>

        {/* Master Control Board */}
        <div className="flex items-center space-x-4 bg-stone-900/80 border border-stone-800/60 p-3 rounded-2xl backdrop-blur-xl">
          {/* Play/Pause Button */}
          <button
            onClick={togglePlay}
            className={`w-14 h-14 rounded-full flex items-center justify-center font-bold text-lg transition-all duration-300 transform hover:scale-105 active:scale-95 ${
              isPlaying
                ? 'bg-gradient-to-r from-red-500 to-orange-600 text-stone-100 shadow-[0_0_20px_rgba(239,68,68,0.4)]'
                : 'bg-gradient-to-r from-emerald-400 to-teal-500 text-stone-950 shadow-[0_0_20px_rgba(16,185,129,0.3)]'
            }`}
          >
            {isPlaying ? (
              <svg className="w-6 h-6 fill-current" viewBox="0 0 24 24"><path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z"/></svg>
            ) : (
              <svg className="w-6 h-6 fill-current translation" viewBox="0 0 24 24" style={{marginLeft: '2px'}}><path d="M8 5v14l11-7z"/></svg>
            )}
          </button>

          {/* BPM Slider */}
          <div className="flex flex-col w-28 md:w-36">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Tempo</span>
              <span className="text-xs font-black text-amber-400">{bpm} BPM</span>
            </div>
            <input
              type="range"
              min="70"
              max="140"
              value={bpm}
              onChange={(e) => setBpm(Number(e.target.value))}
              className="w-full accent-amber-500 h-1 bg-stone-700 rounded-lg cursor-pointer"
            />
          </div>

          {/* Master Volume */}
          <div className="flex flex-col w-20 md:w-24">
            <div className="flex justify-between items-center mb-1">
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-wider">Master</span>
              <span className="text-xs font-black text-stone-300">{Math.round(masterVolume * 100)}%</span>
            </div>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={masterVolume}
              onChange={(e) => setMasterVolume(Number(e.target.value))}
              className="w-full accent-emerald-500 h-1 bg-stone-700 rounded-lg cursor-pointer"
            />
          </div>
        </div>
      </header>

      {/* Main Content Layout */}
      <main className="w-full max-w-7xl px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 my-6 flex-grow z-10">
        
        {/* LEFT COLUMN: Theme sliders & Lyric Visualizer (Col span 5) */}
        <section className="lg:col-span-5 flex flex-col space-y-6">
          {/* Sliders Container */}
          <div className="bg-stone-900/40 border border-stone-800/40 backdrop-blur-xl p-5 rounded-3xl flex flex-col space-y-4">
            <h2 className="text-sm font-bold text-amber-500 uppercase tracking-widest border-b border-stone-850 pb-2 flex items-center">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4"/></svg>
              Anthem Thematic Weights
            </h2>

            {/* Slider 1: Love */}
            <div className="flex flex-col space-y-1">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-500"></span>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-300">Love & Beauty</label>
                </div>
                <span className="text-xs font-black text-red-400">{love}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={love}
                onChange={(e) => setLove(Number(e.target.value))}
                className="w-full accent-red-500 h-2 bg-stone-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-stone-400 italic">Warm pentatonic melodies, expressions of sweet passion</p>
            </div>

            {/* Slider 2: Unity */}
            <div className="flex flex-col space-y-1">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-teal-500"></span>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-300">Regional Unity</label>
                </div>
                <span className="text-xs font-black text-teal-400">{unity}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={unity}
                onChange={(e) => setUnity(Number(e.target.value))}
                className="w-full accent-teal-500 h-2 bg-stone-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-stone-400 italic">Warm harmonic low-pass filter bass, themes of regional brotherhood</p>
            </div>

            {/* Slider 3: Democratic Resolve */}
            <div className="flex flex-col space-y-1">
              <div className="flex justify-between items-center">
                <div className="flex items-center space-x-1.5">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span>
                  <label className="text-xs font-semibold uppercase tracking-wider text-stone-300">Democratic Resolve</label>
                </div>
                <span className="text-xs font-black text-amber-400">{resolve}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={resolve}
                onChange={(e) => setResolve(Number(e.target.value))}
                className="w-full accent-amber-500 h-2 bg-stone-800 rounded-lg cursor-pointer"
              />
              <p className="text-[10px] text-stone-400 italic">Highly syncopated driving basslines, speaking truth to power ("Soro Soke")</p>
            </div>

            <button
              onClick={handleGenerateLyrics}
              disabled={isGenerating}
              className="w-full py-3 mt-2 rounded-2xl bg-gradient-to-r from-amber-500 via-orange-600 to-emerald-500 text-stone-950 font-black uppercase text-xs tracking-wider transition-all duration-300 hover:brightness-110 active:scale-98 disabled:opacity-50 disabled:cursor-not-allowed shadow-[0_0_20px_rgba(245,158,11,0.25)] flex items-center justify-center space-x-2"
            >
              {isGenerating ? (
                <>
                  <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-stone-950" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>We Dey Gen Anthem...</span>
                </>
              ) : (
                <>
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 20 20"><path d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z"/></svg>
                  <span>Generate Anthem of Resolve</span>
                </>
              )}
            </button>
          </div>

          {/* Interactive Lyric Sync Visualizer */}
          <div className="bg-stone-900/40 border border-stone-800/40 backdrop-blur-xl p-5 rounded-3xl flex-grow flex flex-col space-y-4 max-h-[460px] overflow-hidden">
            <div className="flex justify-between items-center border-b border-stone-850 pb-2">
              <h2 className="text-sm font-bold text-emerald-500 uppercase tracking-widest flex items-center">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/></svg>
                Anthemic Lyric Board
              </h2>
              {isPlaying && (
                <div className="flex items-center space-x-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Sync Active</span>
                </div>
              )}
            </div>

            {/* Lyric scroll block */}
            <div className="flex-grow overflow-y-auto space-y-5 pr-2 custom-scrollbar text-center flex flex-col justify-start relative">
              {isGenerating ? (
                <div className="absolute inset-0 flex flex-col items-center justify-center space-y-3 bg-stone-900/30 backdrop-blur-sm rounded-2xl">
                  <p className="text-stone-300 font-bold tracking-wide animate-pulse">{generationTip}</p>
                </div>
              ) : null}

              {/* Title Section */}
              <div className="py-2 border-b border-stone-850/50">
                <span className="text-[10px] uppercase text-amber-500 font-bold tracking-widest">Song Title</span>
                <h3 className="text-xl font-black text-stone-100 uppercase tracking-tight leading-none mt-1">
                  "{lyrics.title}"
                </h3>
              </div>

              {/* Verse 1 */}
              <div
                className={`p-3 rounded-2xl transition-all duration-300 border ${
                  activeSection === 'verse1' && isPlaying
                    ? 'border-amber-500/60 bg-amber-500/5 shadow-[0_0_15px_rgba(245,158,11,0.08)] scale-[1.01]'
                    : 'border-transparent opacity-50'
                } ${activeSection === 'verse1' && isPlaying && isDownbeat ? 'scale-[1.02] border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)] bg-amber-500/10' : ''}`}
                style={{ transformOrigin: 'center', transition: 'all 0.08s ease' }}
              >
                <span className="text-[9px] uppercase font-black text-amber-500 tracking-wider">Verse 1 (Intro Groove)</span>
                <div className="space-y-1 mt-1 text-sm font-semibold text-stone-200">
                  {lyrics.verse1.map((line, idx) => <p key={idx}>{line}</p>)}
                </div>
              </div>

              {/* Pre Chorus */}
              <div
                className={`p-3 rounded-2xl transition-all duration-300 border ${
                  activeSection === 'preChorus' && isPlaying
                    ? 'border-emerald-500/60 bg-emerald-500/5 shadow-[0_0_15px_rgba(16,185,129,0.08)] scale-[1.01]'
                    : 'border-transparent opacity-50'
                } ${activeSection === 'preChorus' && isPlaying && isDownbeat ? 'scale-[1.02] border-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.15)] bg-emerald-500/10' : ''}`}
                style={{ transformOrigin: 'center', transition: 'all 0.08s ease' }}
              >
                <span className="text-[9px] uppercase font-black text-emerald-500 tracking-wider">Pre-Chorus (The Build)</span>
                <div className="space-y-1 mt-1 text-sm font-semibold text-stone-200">
                  {lyrics.preChorus.map((line, idx) => <p key={idx}>{line}</p>)}
                </div>
              </div>

              {/* Chorus */}
              <div
                className={`p-4 rounded-2xl transition-all duration-300 border ${
                  activeSection === 'chorus' && isPlaying
                    ? 'border-red-500/60 bg-red-500/5 shadow-[0_0_20px_rgba(239,68,68,0.1)] scale-[1.02]'
                    : 'border-transparent opacity-55'
                } ${activeSection === 'chorus' && isPlaying && isDownbeat ? 'scale-[1.03] border-red-400 shadow-[0_0_25px_rgba(239,68,68,0.2)] bg-red-500/10' : ''}`}
                style={{ transformOrigin: 'center', transition: 'all 0.08s ease' }}
              >
                <span className="text-[9px] uppercase font-black text-red-500 tracking-wider">Chorus (Democratic Anthem)</span>
                <div className="space-y-1 mt-1 text-base font-extrabold text-stone-100 tracking-tight leading-relaxed uppercase">
                  {lyrics.chorus.map((line, idx) => <p key={idx}>{line}</p>)}
                </div>
              </div>

              {/* Verse 2 */}
              <div
                className={`p-3 rounded-2xl transition-all duration-300 border ${
                  activeSection === 'verse2' && isPlaying
                    ? 'border-amber-500/60 bg-amber-500/5 shadow-[0_0_15px_rgba(245,158,11,0.08)] scale-[1.01]'
                    : 'border-transparent opacity-50'
                } ${activeSection === 'verse2' && isPlaying && isDownbeat ? 'scale-[1.02] border-amber-400 shadow-[0_0_20px_rgba(245,158,11,0.15)] bg-amber-500/10' : ''}`}
                style={{ transformOrigin: 'center', transition: 'all 0.08s ease' }}
              >
                <span className="text-[9px] uppercase font-black text-amber-500 tracking-wider">Verse 2 (Unity Call)</span>
                <div className="space-y-1 mt-1 text-sm font-semibold text-stone-200">
                  {lyrics.verse2.map((line, idx) => <p key={idx}>{line}</p>)}
                </div>
              </div>

              {/* Outro */}
              <div
                className={`p-3 rounded-2xl transition-all duration-300 border ${
                  activeSection === 'outro' && isPlaying
                    ? 'border-cyan-500/60 bg-cyan-500/5 shadow-[0_0_15px_rgba(6,182,212,0.08)] scale-[1.01]'
                    : 'border-transparent opacity-50'
                } ${activeSection === 'outro' && isPlaying && isDownbeat ? 'scale-[1.02] border-cyan-400 shadow-[0_0_20px_rgba(6,182,212,0.15)] bg-cyan-500/10' : ''}`}
                style={{ transformOrigin: 'center', transition: 'all 0.08s ease' }}
              >
                <span className="text-[9px] uppercase font-black text-cyan-400 tracking-wider">Outro (Freedom Resolution)</span>
                <div className="space-y-1 mt-1 text-sm font-bold text-stone-300">
                  {lyrics.outro.map((line, idx) => <p key={idx}>{line}</p>)}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* RIGHT COLUMN: Real-time visualizer, steps grid sequencer, mixer consoles (Col span 7) */}
        <section className="lg:col-span-7 flex flex-col space-y-6">
          
          {/* Real-time Web Audio Waveform Canvas */}
          <div className="bg-stone-900/40 border border-stone-800/40 backdrop-blur-xl p-4 rounded-3xl">
            <div className="flex justify-between items-center mb-2">
              <span className="text-[10px] text-stone-400 font-bold uppercase tracking-widest flex items-center">
                <span className="w-2 h-2 rounded-full bg-amber-500 mr-2 animate-ping"></span>
                Synthesizer Master Waveform Output
              </span>
              <span className="text-[9px] font-bold text-stone-500 tracking-wider uppercase bg-stone-850 px-2 py-0.5 rounded">FM Output Node</span>
            </div>
            <canvas
              ref={canvasRef}
              className="w-full h-32 bg-stone-950 rounded-2xl border border-stone-900 shadow-inner"
            ></canvas>
          </div>

          {/* Step Sequencer Grid */}
          <div className="bg-stone-900/40 border border-stone-800/40 backdrop-blur-xl p-5 rounded-3xl flex flex-col space-y-4">
            <div className="flex justify-between items-center border-b border-stone-850 pb-2">
              <h2 className="text-sm font-bold text-amber-500 uppercase tracking-widest flex items-center">
                <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"/></svg>
                Polyrhythmic Sequencer (16-Step Pad Grid)
              </h2>
              {/* Active Step Indicators */}
              <div className="flex space-x-1">
                {Array.from({ length: 16 }).map((_, stepIdx) => (
                  <span
                    key={stepIdx}
                    className={`w-1.5 h-1.5 rounded-full transition-all duration-100 ${
                      currentStep === stepIdx
                        ? 'bg-amber-400 scale-125'
                        : stepIdx % 4 === 0
                        ? 'bg-stone-600'
                        : 'bg-stone-800'
                    }`}
                  ></span>
                ))}
              </div>
            </div>

            {/* Instrument Rows Container */}
            <div className="space-y-4">
              {tracks.map((track) => (
                <div key={track.id} className="flex flex-col md:flex-row md:items-center space-y-2 md:space-y-0 md:space-x-4 border-b border-stone-900/60 pb-3 last:border-b-0 last:pb-0">
                  {/* Track Controls Mixer Block (Width 44) */}
                  <div className="flex items-center justify-between md:w-44 flex-shrink-0">
                    <div className="flex flex-col">
                      <span className="text-xs font-extrabold text-stone-200 tracking-tight leading-none">{track.name}</span>
                      <span className="text-[9px] text-stone-500 uppercase font-semibold mt-1">Synth Pad</span>
                    </div>

                    {/* Mute (M) and Solo (S) buttons */}
                    <div className="flex items-center space-x-1.5 ml-2">
                      <button
                        onClick={() => toggleMute(track.id)}
                        className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black transition-all ${
                          track.muted
                            ? 'bg-red-500/20 text-red-400 border border-red-500/50 shadow-[0_0_8px_rgba(239,68,68,0.25)]'
                            : 'bg-stone-800 text-stone-400 hover:text-stone-300'
                        }`}
                        title="Mute"
                      >
                        M
                      </button>
                      <button
                        onClick={() => toggleSolo(track.id)}
                        className={`w-6 h-6 rounded flex items-center justify-center text-[10px] font-black transition-all ${
                          track.soloed
                            ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/50 shadow-[0_0_8px_rgba(16,185,129,0.25)]'
                            : 'bg-stone-800 text-stone-400 hover:text-stone-300'
                        }`}
                        title="Solo"
                      >
                        S
                      </button>
                    </div>
                  </div>

                  {/* Step Pad Matrix Grid */}
                  <div className="grid grid-cols-8 md:grid-cols-16 gap-1.5 flex-grow">
                    {track.pattern.map((isActive, stepIdx) => {
                      const isPlayhead = currentStep === stepIdx;
                      return (
                        <button
                          key={stepIdx}
                          onClick={() => togglePad(track.id, stepIdx)}
                          className={`aspect-square md:w-full rounded-lg transition-all duration-100 flex items-center justify-center border ${
                            isActive
                              ? `bg-gradient-to-br ${track.color} border-transparent shadow-[0_0_10px_rgba(245,158,11,0.15)]`
                              : isPlayhead
                              ? 'bg-stone-800 border-stone-600 scale-[0.98]'
                              : 'bg-stone-900 border-stone-850 hover:bg-stone-850'
                          } relative overflow-hidden`}
                        >
                          {/* Pulsing indicator if sequencer sweep active */}
                          {isPlayhead && (
                            <div className="absolute inset-0 bg-stone-100/15 pointer-events-none transition-all"></div>
                          )}
                          {/* Tiny tick lines to outline step divisions */}
                          <div className={`absolute bottom-0.5 right-0.5 w-1 h-1 rounded-full ${stepIdx % 4 === 0 ? 'bg-stone-500/30' : 'bg-transparent'}`}></div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Note legend */}
            <div className="flex justify-between items-center text-[9px] text-stone-500 font-bold border-t border-stone-900/60 pt-2.5">
              <span>Timeline beat indicators: 16 Steps loop</span>
              <div className="flex space-x-3">
                <span className="flex items-center"><span className="w-1.5 h-1.5 bg-stone-700 rounded-full mr-1"></span> Beat divisions</span>
                <span className="flex items-center"><span className="w-1.5 h-1.5 bg-amber-500 rounded-full mr-1"></span> Active playback heads</span>
              </div>
            </div>
          </div>

          {/* Interactive Live Drum Pads Synthesizer & Bass Trigger */}
          <div className="bg-stone-900/40 border border-stone-800/40 backdrop-blur-xl p-5 rounded-3xl flex flex-col space-y-4">
            <h2 className="text-sm font-bold text-emerald-500 uppercase tracking-widest flex items-center">
              <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3"/></svg>
              Live Manual Drum Pads Synthesizer
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
              
              {/* Pad 1: Shekere */}
              <button
                onClick={() => triggerManualSound('shaker')}
                className="py-4 rounded-2xl bg-gradient-to-b from-stone-800 to-stone-900 border border-stone-700 hover:border-amber-400 transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center group shadow-md"
              >
                <div className="w-6 h-6 rounded-full bg-amber-400 group-hover:scale-110 transition-all flex items-center justify-center text-stone-950 font-black text-xs">S</div>
                <span className="text-xs font-bold text-stone-200 mt-2">Shekere</span>
                <span className="text-[8px] text-stone-500 mt-0.5">High-passed Shh</span>
              </button>

              {/* Pad 2: Clave */}
              <button
                onClick={() => triggerManualSound('clave')}
                className="py-4 rounded-2xl bg-gradient-to-b from-stone-800 to-stone-900 border border-stone-700 hover:border-orange-500 transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center group shadow-md"
              >
                <div className="w-6 h-6 rounded-full bg-orange-500 group-hover:scale-110 transition-all flex items-center justify-center text-stone-950 font-black text-xs">C</div>
                <span className="text-xs font-bold text-stone-200 mt-2">Iron Clave</span>
                <span className="text-[8px] text-stone-500 mt-0.5">FM Metal Bell</span>
              </button>

              {/* Pad 3: Kick */}
              <button
                onClick={() => triggerManualSound('kick')}
                className="py-4 rounded-2xl bg-gradient-to-b from-stone-800 to-stone-900 border border-stone-700 hover:border-emerald-500 transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center group shadow-md"
              >
                <div className="w-6 h-6 rounded-full bg-emerald-500 group-hover:scale-110 transition-all flex items-center justify-center text-stone-950 font-black text-xs">K</div>
                <span className="text-xs font-bold text-stone-200 mt-2">Afro Kick</span>
                <span className="text-[8px] text-stone-500 mt-0.5">Sine Bass Sweep</span>
              </button>

              {/* Pad 4: Snare */}
              <button
                onClick={() => triggerManualSound('snare')}
                className="py-4 rounded-2xl bg-gradient-to-b from-stone-800 to-stone-900 border border-stone-700 hover:border-cyan-500 transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center group shadow-md"
              >
                <div className="w-6 h-6 rounded-full bg-cyan-500 group-hover:scale-110 transition-all flex items-center justify-center text-stone-950 font-black text-xs">R</div>
                <span className="text-xs font-bold text-stone-200 mt-2">Rimshot/Snare</span>
                <span className="text-[8px] text-stone-500 mt-0.5">Snappy White Noise</span>
              </button>

              {/* Pad 5: FM Bass */}
              <button
                onClick={() => triggerManualSound('bass')}
                className="py-4 rounded-2xl bg-gradient-to-b from-stone-800 to-stone-900 border border-stone-700 hover:border-red-500 transition-all hover:scale-[1.02] active:scale-[0.98] flex flex-col items-center group col-span-2 sm:col-span-1 shadow-md"
              >
                <div className="w-6 h-6 rounded-full bg-red-500 group-hover:scale-110 transition-all flex items-center justify-center text-stone-950 font-black text-xs">B</div>
                <span className="text-xs font-bold text-stone-200 mt-2">FM Bass Sub</span>
                <span className="text-[8px] text-stone-500 mt-0.5">55Hz carrier sine</span>
              </button>

            </div>
          </div>

        </section>
      </main>

      {/* Footer copyright */}
      <footer className="w-full max-w-7xl px-6 text-center text-[10px] text-stone-500 font-bold uppercase tracking-widest mt-4">
        © 2026 Free Nation Board (FNB) • Built with Native Web Audio API Synthesizers
      </footer>
    </div>
  );
}
