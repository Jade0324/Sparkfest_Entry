import { useCallback, useEffect, useRef } from 'react';
import { encodeWav, toBase64 } from '../lib/wav';

const TARGET_RATE = 16000;
const MAX_SECONDS = 10;

// Tiny AudioWorklet that forwards raw mic samples to the main thread.
const WORKLET = `
class LoroRecorder extends AudioWorkletProcessor {
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (ch) this.port.postMessage(ch.slice(0));
    return true;
  }
}
registerProcessor('loro-recorder', LoroRecorder);
`;

/**
 * Records the child's voice as 16 kHz mono WAV (what Gemini evaluates).
 * The mic stays open for the whole session so the browser asks only once.
 *   await start()   → begins capturing
 *   await stop()    → { base64, mimeType, seconds } or null
 */
export default function useAudioRecorder() {
  const ctxRef = useRef(null);
  const streamRef = useRef(null);
  const nodeRef = useRef(null);
  const chunksRef = useRef([]);
  const recordingRef = useRef(false);
  const levelRef = useRef(0);
  const lastUrlRef = useRef(null);

  const ensureOpen = useCallback(async () => {
    if (ctxRef.current && streamRef.current) return;
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    const ctx = new AudioContext();
    const url = URL.createObjectURL(new Blob([WORKLET], { type: 'application/javascript' }));
    await ctx.audioWorklet.addModule(url);
    URL.revokeObjectURL(url);
    const source = ctx.createMediaStreamSource(stream);
    const node = new AudioWorkletNode(ctx, 'loro-recorder');
    node.port.onmessage = (e) => {
      if (!recordingRef.current) return;
      chunksRef.current.push(e.data);
      let sum = 0;
      for (let i = 0; i < e.data.length; i++) sum += e.data[i] * e.data[i];
      levelRef.current = Math.min(1, Math.sqrt(sum / e.data.length) * 6);
    };
    source.connect(node);
    // Keep the node in the rendering graph (muted) so the browser runs it.
    const mute = ctx.createGain();
    mute.gain.value = 0;
    node.connect(mute).connect(ctx.destination);
    streamRef.current = stream;
    ctxRef.current = ctx;
    nodeRef.current = node;
  }, []);

  const start = useCallback(async () => {
    await ensureOpen();
    if (ctxRef.current.state === 'suspended') await ctxRef.current.resume();
    chunksRef.current = [];
    recordingRef.current = true;
  }, [ensureOpen]);

  const stop = useCallback(async () => {
    if (!recordingRef.current) return null;
    recordingRef.current = false;
    levelRef.current = 0;
    const ctx = ctxRef.current;
    const chunks = chunksRef.current;
    chunksRef.current = [];
    if (!ctx || chunks.length === 0) return null;

    const length = Math.min(
      chunks.reduce((n, c) => n + c.length, 0),
      Math.round(ctx.sampleRate * MAX_SECONDS),
    );
    const samples = new Float32Array(length);
    let offset = 0;
    for (const c of chunks) {
      if (offset >= length) break;
      samples.set(c.subarray(0, length - offset), offset);
      offset += c.length;
    }
    const wav = encodeWav(samples, ctx.sampleRate, TARGET_RATE);
    // Keep a local copy so the child can hear themselves ("You said…").
    if (lastUrlRef.current) URL.revokeObjectURL(lastUrlRef.current);
    lastUrlRef.current = URL.createObjectURL(new Blob([wav], { type: 'audio/wav' }));
    return { base64: toBase64(wav), mimeType: 'audio/wav', seconds: length / ctx.sampleRate, url: lastUrlRef.current };
  }, []);

  const close = useCallback(() => {
    recordingRef.current = false;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    nodeRef.current?.disconnect();
    ctxRef.current?.close().catch(() => {});
    streamRef.current = null;
    ctxRef.current = null;
    nodeRef.current = null;
  }, []);

  useEffect(() => close, [close]);

  /** 0–1 loudness of the mic while recording (for the live meter). */
  const getLevel = useCallback(() => levelRef.current, []);

  return { start, stop, close, getLevel, supported: Boolean(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode) };
}
