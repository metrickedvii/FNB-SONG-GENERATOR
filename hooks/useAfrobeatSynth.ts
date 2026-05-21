import { useState, useEffect, useRef } from 'react';

// Instrument tracks definition
export interface Track {
  id: string;
  name: string;
  color: string;
  pattern: boolean[];
  muted: boolean;
  soloed: boolean;
  volume: number; // 0 to 1
}

// African Modal Pentatonic Scale frequencies (A Minor Pentatonic: A1, C2, D2, E2, G2, A2)
const BASS_FREQS = {
  A1: 55.00,
  C2: 65.41,
  D2: 73.42,
  E2: 82.41,
  G2: 98.00,
  A2: 110.00,
  C3: 130.81,
};

// Default Patterns (16 steps, representing a 4/4 Afrobeat loop)
const DEFAULT_SHAKER = [true, true, true, true, true, true, true, true, true, true, true, true, true, true, true, true];
// Classic Tony Allen Clave / Bell pattern
const DEFAULT_CLAVE = [true, false, false, true, false, false, true, false, false, true, false, true, false, true, false, false];
// Syncopated Afrobeat Kick pattern
const DEFAULT_KICK = [true, false, false, false, false, false, true, false, true, false, true, false, false, true, false, false];
// Snare rimshot/response pattern
const DEFAULT_SNARE = [false, false, false, false, true, false, false, false, false, false, false, true, true, false, true, false];

export function useAfrobeatSynth(
  loveWeight: number = 50,
  unityWeight: number = 50,
  resolveWeight: number = 50
) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [bpm, setBpm] = useState(96);
  const [currentStep, setCurrentStep] = useState(-1);
  const [masterVolume, setMasterVolume] = useState(0.8);
  
  // Track State
  const [tracks, setTracks] = useState<Track[]>([
    { id: 'shaker', name: 'Shekere / Shaker', color: 'from-amber-400 to-yellow-600', pattern: DEFAULT_SHAKER, muted: false, soloed: false, volume: 0.6 },
    { id: 'clave', name: 'Conclave Bell', color: 'from-orange-500 to-red-600', pattern: DEFAULT_CLAVE, muted: false, soloed: false, volume: 0.75 },
    { id: 'kick', name: 'Afro Kick', color: 'from-emerald-500 to-teal-700', pattern: DEFAULT_KICK, muted: false, soloed: false, volume: 0.9 },
    { id: 'snare', name: 'Tony Snare/Rim', color: 'from-cyan-500 to-blue-700', pattern: DEFAULT_SNARE, muted: false, soloed: false, volume: 0.8 },
  ]);

  // Audio Context & Node Refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const masterGainRef = useRef<GainNode | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);

  // Scheduler Clock Refs
  const schedulerTimerId = useRef<number | null>(null);
  const nextNoteTimeRef = useRef(0.0);
  const stepRef = useRef(0);
  const bpmRef = useRef(bpm);

  // Sync references to parameters to avoid tearing in the high-frequency tick loop
  useEffect(() => {
    bpmRef.current = bpm;
  }, [bpm]);

  // Handle master volume adjustments
  useEffect(() => {
    if (masterGainRef.current) {
      masterGainRef.current.gain.setValueAtTime(masterVolume, audioCtxRef.current?.currentTime || 0);
    }
  }, [masterVolume]);

  // Initialize Web Audio Context
  const initAudio = () => {
    if (!audioCtxRef.current) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      audioCtxRef.current = new AudioCtxClass();
      
      // Create Master Gain Node
      masterGainRef.current = audioCtxRef.current.createGain();
      masterGainRef.current.gain.setValueAtTime(masterVolume, audioCtxRef.current.currentTime);

      // Create Analyser Node for the Visual Waveform
      analyserRef.current = audioCtxRef.current.createAnalyser();
      analyserRef.current.fftSize = 256;

      // Connections: Synth -> MasterGain -> Analyser -> Output
      masterGainRef.current.connect(analyserRef.current);
      analyserRef.current.connect(audioCtxRef.current.destination);
    }

    if (audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume();
    }
  };

  // Helper to generate White Noise Buffer (used for Shaker & Snare)
  const getNoiseBuffer = (ctx: AudioContext) => {
    const bufferSize = ctx.sampleRate * 2; // 2 seconds of noise
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  };

  // -------------------------------------------------------------
  // SYNTHESIZED INSTRUMENTS (Direct Web Audio API Synthesis)
  // -------------------------------------------------------------

  // 1. Synthesize Shekere Shaker
  const playShaker = (ctx: AudioContext, time: number, vol: number, stepIndex: number) => {
    const source = ctx.createBufferSource();
    source.buffer = getNoiseBuffer(ctx);

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    // Frequency sweeps or shifts on steps to simulate shaker motions
    const isDownbeat = stepIndex % 4 === 0;
    filter.frequency.setValueAtTime(isDownbeat ? 6500 : 8000, time);

    const gain = ctx.createGain();
    // Shaker accent logic: make downbeats heavier
    const accent = isDownbeat ? 1.0 : (stepIndex % 2 === 0 ? 0.6 : 0.35);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(vol * accent * 0.25, time + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, time + (isDownbeat ? 0.08 : 0.04));

    source.connect(filter);
    filter.connect(gain);
    gain.connect(masterGainRef.current!);

    source.start(time);
    source.stop(time + 0.1);
  };

  // 2. Synthesize Clave Metallic Bell
  const playClave = (ctx: AudioContext, time: number, vol: number) => {
    const osc = ctx.createOscillator();
    const oscMod = ctx.createOscillator();
    const modGain = ctx.createGain();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(950, time); // Bright metallic bell pitch

    // FM modulation to give it a rich metallic chime
    oscMod.type = 'sine';
    oscMod.frequency.setValueAtTime(1425, time); // Harmonic ratio
    modGain.gain.setValueAtTime(1200, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1050, time);
    filter.Q.setValueAtTime(8, time);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(vol * 0.45, time + 0.002);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.06);

    oscMod.connect(modGain);
    modGain.connect(osc.frequency);
    
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(masterGainRef.current!);

    oscMod.start(time);
    osc.start(time);

    oscMod.stop(time + 0.08);
    osc.stop(time + 0.08);
  };

  // 3. Synthesize Warm Punchy Afro Kick
  const playKick = (ctx: AudioContext, time: number, vol: number) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    // Classic rapid pitch sweep down for a punchy kick transient
    osc.frequency.setValueAtTime(140, time);
    osc.frequency.exponentialRampToValueAtTime(45, time + 0.085);

    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(vol * 1.1, time + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.28);

    osc.connect(gain);
    gain.connect(masterGainRef.current!);

    osc.start(time);
    osc.stop(time + 0.3);
  };

  // 4. Synthesize Tony Allen Syncopated Snare/Rim
  const playSnare = (ctx: AudioContext, time: number, vol: number) => {
    // A combo of noisy rim and fundamental metal body
    const noiseSource = ctx.createBufferSource();
    noiseSource.buffer = getNoiseBuffer(ctx);

    const noiseFilter = ctx.createBiquadFilter();
    noiseFilter.type = 'bandpass';
    noiseFilter.frequency.setValueAtTime(1200, time);
    noiseFilter.Q.setValueAtTime(3, time);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.001, time);
    noiseGain.gain.exponentialRampToValueAtTime(vol * 0.22, time + 0.005);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.095);

    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseGain);
    noiseGain.connect(masterGainRef.current!);

    // Fundamental strike oscillator (Rim body)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();

    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(178, time); // Warm mid range snare punch
    bodyOsc.frequency.exponentialRampToValueAtTime(120, time + 0.05);

    bodyGain.gain.setValueAtTime(0.001, time);
    bodyGain.gain.exponentialRampToValueAtTime(vol * 0.45, time + 0.003);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    bodyOsc.connect(bodyGain);
    bodyGain.connect(masterGainRef.current!);

    noiseSource.start(time);
    bodyOsc.start(time);

    noiseSource.stop(time + 0.12);
    bodyOsc.stop(time + 0.12);
  };

  // 5. Synthesize Warm FM Bassline
  const playBassNote = (ctx: AudioContext, time: number, freq: number, duration: number, vol: number) => {
    const carrier = ctx.createOscillator();
    const modulator = ctx.createOscillator();
    const modGain = ctx.createGain();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    // FM Bass Architecture
    carrier.type = 'sawtooth';
    carrier.frequency.setValueAtTime(freq, time);

    modulator.type = 'sine';
    modulator.frequency.setValueAtTime(freq * 2, time); // 2nd harmonic modulator
    
    // Modulator gain varies dynamic warmth based on resolve weight
    const modulationIndex = 150 + (resolveWeight * 1.5);
    modGain.gain.setValueAtTime(modulationIndex, time);

    // Warm Low Pass filter to cut digital harshness
    filter.type = 'lowpass';
    const filterCutoff = 220 + (unityWeight * 1.5); // Unity adds dynamic warmth/presence
    filter.frequency.setValueAtTime(filterCutoff, time);
    filter.frequency.exponentialRampToValueAtTime(filterCutoff * 0.6, time + duration);

    // Amplitude envelope
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.exponentialRampToValueAtTime(vol * 0.42, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(vol * 0.2, time + duration * 0.4);
    gain.gain.linearRampToValueAtTime(0.001, time + duration);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    
    carrier.connect(filter);
    filter.connect(gain);
    gain.connect(masterGainRef.current!);

    modulator.start(time);
    carrier.start(time);

    modulator.stop(time + duration + 0.05);
    carrier.stop(time + duration + 0.05);
  };

  // -------------------------------------------------------------
  // DYNAMIC BASSLINE PATTERN GENERATOR
  // -------------------------------------------------------------
  // Bassline shifts syncopation based on resolveWeight and pitches based on loveWeight
  const scheduleBassline = (ctx: AudioContext, step: number, time: number, stepDuration: number) => {
    // Determine active bass beats. A high Democratic Resolve slider increases syncopated driving note placements.
    let playBass = false;
    let targetFreq = BASS_FREQS.A1;
    let durationSteps = 1;

    // Grid scheduling for 16 steps
    if (resolveWeight >= 65) {
      // Busy, highly syncopated resolve pattern
      const activeSteps = [0, 2, 3, 5, 8, 10, 11, 13];
      playBass = activeSteps.includes(step);
      
      // Select moving bass melody
      const stepMelody: Record<number, number> = {
        0: BASS_FREQS.A1,
        2: BASS_FREQS.C2,
        3: BASS_FREQS.D2,
        5: BASS_FREQS.E2,
        8: BASS_FREQS.A1,
        10: BASS_FREQS.G2,
        11: BASS_FREQS.E2,
        13: BASS_FREQS.D2,
      };
      targetFreq = stepMelody[step] || BASS_FREQS.A1;
      durationSteps = step === 5 || step === 13 ? 2 : 1;
    } else if (unityWeight >= 45) {
      // Warm grounding walking groove
      const activeSteps = [0, 4, 8, 10, 12];
      playBass = activeSteps.includes(step);
      
      const stepMelody: Record<number, number> = {
        0: BASS_FREQS.A1,
        4: BASS_FREQS.D2,
        8: BASS_FREQS.E2,
        10: BASS_FREQS.G2,
        12: BASS_FREQS.A1,
      };
      targetFreq = stepMelody[step] || BASS_FREQS.A1;
      durationSteps = 2;
    } else {
      // Basic modal foundation pattern
      const activeSteps = [0, 6, 8, 14];
      playBass = activeSteps.includes(step);
      
      const stepMelody: Record<number, number> = {
        0: BASS_FREQS.A1,
        6: BASS_FREQS.C2,
        8: BASS_FREQS.A1,
        14: BASS_FREQS.G2,
      };
      targetFreq = stepMelody[step] || BASS_FREQS.A1;
      durationSteps = 2;
    }

    // Melodic shift adjustment for Love Slider (Love scales up octave structures or pentatonic steps)
    if (loveWeight > 70 && step % 4 === 0) {
      // Drive it up an octave for sweeter, lighter melodic feel
      targetFreq *= 2;
    }

    if (playBass) {
      // Mute/Solo logic check for Bass
      const isSoloActive = tracks.some(t => t.soloed);
      const isMuted = false; // Bass isn't a mutable track block, is a custom backing node
      const shouldPlay = !isMuted && (!isSoloActive);

      if (shouldPlay) {
        playBassNote(ctx, time, targetFreq, stepDuration * durationSteps * 0.9, 0.85);
      }
    }
  };

  // -------------------------------------------------------------
  // LOOK-AHEAD TIMER SCHEDULER
  // -------------------------------------------------------------
  const scheduleAheadTime = 0.12; // 120ms schedule window
  const lookahead = 25.0; // Poll clock every 25ms

  const scheduleNote = (stepIndex: number, time: number, ctx: AudioContext) => {
    // Step duration of a 16th note
    const stepDuration = 60.0 / bpmRef.current / 4.0;

    // 1. Play Synthesizer Backing Bassline
    scheduleBassline(ctx, stepIndex, time, stepDuration);

    // 2. Play Sequencer Grid Tracks
    const isSoloActive = tracks.some(t => t.soloed);

    tracks.forEach((track) => {
      // Check if this step is active for the track
      if (track.pattern[stepIndex]) {
        // Evaluate Mute & Solo overrides
        const isAllowedToPlay = isSoloActive 
          ? track.soloed && !track.muted 
          : !track.muted;

        if (isAllowedToPlay) {
          const finalVol = track.volume;
          
          switch (track.id) {
            case 'shaker':
              playShaker(ctx, time, finalVol, stepIndex);
              break;
            case 'clave':
              playClave(ctx, time, finalVol);
              break;
            case 'kick':
              playKick(ctx, time, finalVol);
              break;
            case 'snare':
              playSnare(ctx, time, finalVol);
              break;
          }
        }
      }
    });
  };

  // Main polling scheduler loop runs standard lookup
  const scheduler = () => {
    if (!audioCtxRef.current) return;

    while (nextNoteTimeRef.current < audioCtxRef.current.currentTime + scheduleAheadTime) {
      // Schedule current step notes
      scheduleNote(stepRef.current, nextNoteTimeRef.current, audioCtxRef.current);
      
      // Broadcast step index to React UI
      const currentScheduledStep = stepRef.current;
      const scheduledTime = nextNoteTimeRef.current;
      
      // Calculate delay to sync UI highlight precisely with actual hardware trigger
      const delay = Math.max(0, (scheduledTime - audioCtxRef.current.currentTime) * 1000);
      setTimeout(() => {
        setCurrentStep(currentScheduledStep);
      }, delay);

      // Advance clock by one 16th note length
      const secondsPerBeat = 60.0 / bpmRef.current;
      const stepDuration = secondsPerBeat / 4.0;
      nextNoteTimeRef.current += stepDuration;

      // Rotate steps
      stepRef.current = (stepRef.current + 1) % 16;
    }
  };

  // Play/Pause Controller Toggle
  const togglePlay = () => {
    initAudio();
    const ctx = audioCtxRef.current!;

    if (isPlaying) {
      setIsPlaying(false);
      setCurrentStep(-1);
      
      if (schedulerTimerId.current !== null) {
        clearInterval(schedulerTimerId.current);
        schedulerTimerId.current = null;
      }
    } else {
      setIsPlaying(true);
      stepRef.current = 0;
      nextNoteTimeRef.current = ctx.currentTime + 0.05;
      
      // Start Lookahead Scheduling polling
      schedulerTimerId.current = window.setInterval(scheduler, lookahead);
    }
  };

  // Instantly trigger an instrument on click (Manual Drum Pad Synthesizer)
  const triggerManualSound = (trackId: string) => {
    initAudio();
    const ctx = audioCtxRef.current!;
    const time = ctx.currentTime;
    
    // Find volume
    const track = tracks.find(t => t.id === trackId);
    const volume = track ? track.volume : 0.8;

    switch (trackId) {
      case 'shaker':
        playShaker(ctx, time, volume, 0);
        break;
      case 'clave':
        playClave(ctx, time, volume);
        break;
      case 'kick':
        playKick(ctx, time, volume);
        break;
      case 'snare':
        playSnare(ctx, time, volume);
        break;
      case 'bass':
        playBassNote(ctx, time, BASS_FREQS.A1 * 2, 0.35, volume);
        break;
    }
  };

  // Sequence Grid Interactive Toggles
  const togglePad = (trackId: string, stepIndex: number) => {
    setTracks(prev => prev.map(track => {
      if (track.id === trackId) {
        const newPattern = [...track.pattern];
        newPattern[stepIndex] = !newPattern[stepIndex];
        return { ...track, pattern: newPattern };
      }
      return track;
    }));
  };

  // Mute / Solo triggers
  const toggleMute = (trackId: string) => {
    setTracks(prev => prev.map(t => t.id === trackId ? { ...t, muted: !t.muted } : t));
  };

  const toggleSolo = (trackId: string) => {
    setTracks(prev => {
      const target = prev.find(t => t.id === trackId);
      if (!target) return prev;
      const willSolo = !target.soloed;
      
      return prev.map(t => {
        if (t.id === trackId) {
          return { ...t, soloed: willSolo };
        }
        return { ...t, soloed: willSolo ? false : t.soloed }; // Toggle other solos off if singular solo is used
      });
    });
  };

  const setTrackVolume = (trackId: string, value: number) => {
    setTracks(prev => prev.map(t => t.id === trackId ? { ...t, volume: value } : t));
  };

  // Clean timers on unmount
  useEffect(() => {
    return () => {
      if (schedulerTimerId.current !== null) {
        clearInterval(schedulerTimerId.current);
      }
    };
  }, []);

  return {
    isPlaying,
    bpm,
    setBpm,
    currentStep,
    masterVolume,
    setMasterVolume,
    tracks,
    analyser: analyserRef.current,
    togglePlay,
    triggerManualSound,
    togglePad,
    toggleMute,
    toggleSolo,
    setTrackVolume,
  };
}
