import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

// ── Shared across the whole app ─────────────────────────────
// "lang|text" → Promise<{ url, words }>. LORO repeats lines a lot; each is fetched once.
const clipCache = new Map();
// After a server failure, skip it for a while instead of waiting on it each time.
let serverDownUntil = 0;
const SERVER_RETRY_MS = 60_000;

// One AudioContext + analyser for LORO's "beak" (bobbing with his voice).
let audioCtx = null;
function analyserFor(audio) {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state !== 'running') return null; // not unlocked yet: play directly
    const src = audioCtx.createMediaElementSource(audio);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    src.connect(analyser);
    analyser.connect(audioCtx.destination);
    return analyser;
  } catch {
    return null;
  }
}
/** Call from a tap handler so later playback can drive the analyser. */
export function unlockAudio() {
  try {
    audioCtx ??= new AudioContext();
    if (audioCtx.state === 'suspended') audioCtx.resume();
  } catch {
    /* ignore */
  }
}

function b64ToBlobUrl(b64, mime) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return URL.createObjectURL(new Blob([bytes], { type: mime }));
}

function fetchClip(text, lang) {
  const key = `${lang}|${text}`;
  if (!clipCache.has(key)) {
    const p = api.tts
      .line(text, lang)
      .then((r) => ({ url: b64ToBlobUrl(r.audioBase64, r.mimeType), words: r.words ?? [], provider: r.provider }))
      .catch((err) => {
        clipCache.delete(key);
        if (err.status === 0 || err.status >= 500) serverDownUntil = Date.now() + SERVER_RETRY_MS;
        throw err;
      });
    clipCache.set(key, p);
  }
  return clipCache.get(key);
}

function pickVoice(locale) {
  const voices = window.speechSynthesis?.getVoices?.() ?? [];
  const base = locale.split('-')[0];
  return (
    voices.find((v) => v.lang === locale) ||
    voices.find((v) => v.lang?.startsWith(base)) ||
    (base === 'fil' ? voices.find((v) => v.lang?.startsWith('tl')) : null) ||
    null
  );
}

/** Splits text into display words. */
export const splitWords = (text) => text.split(/\s+/).filter(Boolean);

/** Rough timings when the voice gives none: proportional to word length. */
function estimateTimings(words, duration) {
  const weights = words.map((w) => w.length + 2);
  const total = weights.reduce((a, b) => a + b, 0);
  let t = 0;
  return words.map((w, i) => {
    const start = t;
    t += (weights[i] / total) * duration;
    return { text: w, start, end: t };
  });
}

/** A tiny external store so captions and LORO's bobbing re-render alone, not the whole page. */
function createVoiceStore() {
  let snapshot = { speaking: false, text: '', words: [], index: -1 };
  let level = 0;
  const listeners = new Set();
  return {
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    getSnapshot: () => snapshot,
    set: (patch) => {
      snapshot = { ...snapshot, ...patch };
      listeners.forEach((fn) => fn());
    },
    /** 0–1 loudness of LORO's voice right now (read every animation frame). */
    getLevel: () => level,
    setLevel: (v) => {
      level = v;
    },
  };
}

/**
 * LORO's voice.
 *   speak(text, { slow })  → Promise that resolves when LORO stops talking
 *   prefetch([texts])      → warm the cache for upcoming lines
 *   cancel()               → stop immediately
 *   isSpeaking             → for mic gating
 *   store                  → caption words + live loudness for <Caption> and <TalkingLoro>
 */
export default function useLoro(langOverride) {
  const { child } = useApp();
  const baseRate = child?.speechRate ?? 0.85;
  const lang = langOverride ?? child?.language ?? 'EN';
  const locale = lang === 'TL' ? 'fil-PH' : 'en-US';

  const store = useMemo(createVoiceStore, []);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const audioRef = useRef(null);
  const resolveRef = useRef(null);
  const genRef = useRef(0);
  const rafRef = useRef(0);

  const stopMeter = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    store.setLevel(0);
  }, [store]);

  const finish = useCallback(() => {
    stopMeter();
    setIsSpeaking(false);
    store.set({ speaking: false, index: -1 });
    const r = resolveRef.current;
    resolveRef.current = null;
    if (r) r();
  }, [store, stopMeter]);

  const stopPlayback = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    window.speechSynthesis?.cancel();
    stopMeter();
  }, [stopMeter]);

  const cancel = useCallback(() => {
    genRef.current += 1;
    stopPlayback();
    finish();
  }, [stopPlayback, finish]);

  /** Drives word highlighting (and loudness, when an analyser is available) while audio plays. */
  const runMeter = useCallback(
    (audio, timings, analyser, myGen) => {
      const buf = analyser ? new Uint8Array(analyser.fftSize) : null;
      let lastIndex = -1;
      const tick = () => {
        if (genRef.current !== myGen) return;
        const now = audio.currentTime;
        let idx = -1;
        for (let i = 0; i < timings.length; i++) if (now >= timings[i].start - 0.05) idx = i;
        if (idx !== lastIndex) {
          lastIndex = idx;
          store.set({ index: idx });
        }
        if (analyser) {
          analyser.getByteTimeDomainData(buf);
          let sum = 0;
          for (let i = 0; i < buf.length; i++) {
            const v = (buf[i] - 128) / 128;
            sum += v * v;
          }
          store.setLevel(Math.min(1, Math.sqrt(sum / buf.length) * 4));
        } else {
          // No analyser (audio not unlocked yet): a gentle fake "talk" wobble
          store.setLevel(audio.paused ? 0 : 0.35 + 0.35 * Math.abs(Math.sin(now * 14)));
        }
        rafRef.current = requestAnimationFrame(tick);
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [store],
  );

  const speakBrowser = useCallback(
    (text, rate, myGen) => {
      if (!('speechSynthesis' in window)) {
        finish();
        return;
      }
      const words = splitWords(text);
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = locale;
      const voice = pickVoice(locale);
      if (voice) utter.voice = voice;
      utter.rate = Math.min(Math.max(rate * 1.05, 0.5), 1.5);
      utter.pitch = 1.15;
      utter.onboundary = (e) => {
        if (genRef.current !== myGen || e.name !== 'word') return;
        const before = text.slice(0, e.charIndex).trim();
        store.set({ index: before ? splitWords(before).length : 0 });
        store.setLevel(0.6);
        setTimeout(() => store.setLevel(0.2), 120);
      };
      const done = () => {
        if (genRef.current === myGen) finish();
      };
      utter.onend = done;
      utter.onerror = done;
      store.set({ words: words.map((w) => ({ text: w })), index: 0 });
      window.speechSynthesis.speak(utter);
    },
    [locale, finish, store],
  );

  const speak = useCallback(
    (text, { slow = false } = {}) =>
      new Promise((resolve) => {
        const clean = text?.trim();
        if (!clean) {
          resolve();
          return;
        }
        genRef.current += 1;
        const myGen = genRef.current;
        stopPlayback();
        const prev = resolveRef.current;
        resolveRef.current = resolve;
        if (prev) prev();
        setIsSpeaking(true);
        store.set({ speaking: true, text: clean, words: splitWords(clean).map((w) => ({ text: w })), index: -1 });

        const rate = Math.min(Math.max(baseRate * (slow ? 0.78 : 1), 0.4), 2);

        if (Date.now() < serverDownUntil) {
          speakBrowser(clean, rate, myGen);
          return;
        }
        fetchClip(clean, lang)
          .then(({ url, words }) => {
            if (genRef.current !== myGen) return;
            const audio = new Audio(url);
            audio.playbackRate = rate;
            audio.preservesPitch = true;
            audioRef.current = audio;
            const analyser = analyserFor(audio);
            const done = () => {
              if (genRef.current !== myGen) return;
              audioRef.current = null;
              finish();
            };
            audio.onended = done;
            audio.onerror = () => {
              if (genRef.current === myGen) speakBrowser(clean, rate, myGen);
            };
            audio.onloadedmetadata = () => {
              if (genRef.current !== myGen) return;
              const timings = words.length ? words : estimateTimings(splitWords(clean), audio.duration || 1);
              store.set({ words: timings });
              runMeter(audio, timings, analyser, myGen);
            };
            audio.play().catch(() => {
              if (genRef.current === myGen) speakBrowser(clean, rate, myGen);
            });
          })
          .catch(() => {
            if (genRef.current === myGen) speakBrowser(clean, rate, myGen);
          });
      }),
    [baseRate, lang, stopPlayback, finish, speakBrowser, runMeter, store],
  );

  const prefetch = useCallback(
    (texts) => {
      if (Date.now() < serverDownUntil) return;
      texts.filter(Boolean).forEach((t) => fetchClip(t.trim(), lang).catch(() => {}));
    },
    [lang],
  );

  const wait = useCallback((ms) => new Promise((r) => setTimeout(r, ms)), []);

  useEffect(
    () => () => {
      genRef.current += 1;
      stopPlayback();
    },
    [stopPlayback],
  );

  return { speak, prefetch, cancel, wait, isSpeaking, store };
}
