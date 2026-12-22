import { useEffect, useRef, useState, type FormEvent } from "react";
import { api, type DoctorContext, type DoctorLang, type DoctorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

interface CrazyDoctorProps {
  context: DoctorContext;
  /** Starts at 0. Each new number greater than 0 opens the chat. */
  openSignal?: number;
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechResultEvent = {
  resultIndex: number;
  results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }>;
};

function getSpeechRecognition(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/** Decode base64 into bytes with no extra network request. */
function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

/** Raw 16-bit mono PCM from the voice service to an AudioBuffer. */
function pcmToBuffer(ctx: AudioContext, bytes: Uint8Array, mime: string): AudioBuffer {
  const rateMatch = /rate=(\d+)/.exec(mime);
  const rate = rateMatch ? Number(rateMatch[1]) : 24000;
  const sampleCount = Math.floor(bytes.length / 2);
  const view = new DataView(bytes.buffer, bytes.byteOffset, sampleCount * 2);
  const buffer = ctx.createBuffer(1, Math.max(1, sampleCount), rate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < sampleCount; i += 1) {
    channel[i] = view.getInt16(i * 2, true) / 32768;
  }
  return buffer;
}

/** Lower the sample rate to 16 kHz for a small voice upload. */
function resample(input: Float32Array, inRate: number, outRate: number): Float32Array {
  if (inRate === outRate) return input;
  const ratio = inRate / outRate;
  const length = Math.max(1, Math.floor(input.length / ratio));
  const out = new Float32Array(length);
  for (let i = 0; i < length; i += 1) {
    const pos = i * ratio;
    const i0 = Math.floor(pos);
    const frac = pos - i0;
    const a = input[i0] ?? 0;
    const b = input[Math.min(i0 + 1, input.length - 1)] ?? 0;
    out[i] = a + (b - a) * frac;
  }
  return out;
}

/** Mono 16-bit PCM as a WAV file, so the server can hear it on every browser. */
function encodeWav(samples: Float32Array, inRate: number): Uint8Array {
  const pcm = resample(samples, inRate, 16000);
  const bytes = new Uint8Array(44 + pcm.length * 2);
  const view = new DataView(bytes.buffer);
  const writeText = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i += 1) bytes[offset + i] = value.charCodeAt(i);
  };
  writeText(0, "RIFF");
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, 16000, true);
  view.setUint32(28, 32000, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }
  return bytes;
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  const chunk = 0x2000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary);
}

type MicSession = {
  mode: "starting" | "recording" | "speech";
  recognition: SpeechRecognitionLike | null;
  finalText: string;
  errorCode: string | null;
  recorder: BackupRecorder | null;
  ended: boolean;
};

type BackupRecorder = {
  /** Stop the mic. Returns the WAV upload, or null when nobody spoke. */
  stop: () => { audio: string; mime: string } | null;
  cancel: () => void;
};

/** Record the mic in the page. This works even when the browser's own speech service is blocked. */
async function startBackupRecorder(
  onDone: () => void,
  isCancelled: () => boolean,
): Promise<BackupRecorder | null> {
  if (!navigator.mediaDevices?.getUserMedia || typeof AudioContext === "undefined") return null;
  // Do not wait forever if the browser holds a permission prompt.
  const micRequest = navigator.mediaDevices.getUserMedia({ audio: true });
  const timeout = new Promise<null>((resolve) => {
    window.setTimeout(() => resolve(null), 8000);
  });
  const stream = await Promise.race([micRequest, timeout]).catch(() => null);
  if (!stream) {
    // Stop the mic if it turns on later.
    void micRequest.then((late) => late.getTracks().forEach((track) => track.stop())).catch(() => undefined);
    return null;
  }
  if (isCancelled()) {
    stream.getTracks().forEach((track) => track.stop());
    return null;
  }
  const ctx = new AudioContext();
  if (ctx.state === "suspended") void ctx.resume();
  const rate = ctx.sampleRate;
  const source = ctx.createMediaStreamSource(stream);
  const node = ctx.createScriptProcessor(4096, 1, 1);
  const chunks: Float32Array[] = [];
  const startedAt = performance.now();
  let spoke = false;
  let quietSince = 0;
  let active = true;
  const cleanup = () => {
    if (!active) return;
    active = false;
    try {
      node.onaudioprocess = null;
      node.disconnect();
      source.disconnect();
      void ctx.close();
      stream.getTracks().forEach((track) => track.stop());
    } catch {
      // Already closed.
    }
  };
  node.onaudioprocess = (event) => {
    if (!active) return;
    const input = event.inputBuffer.getChannelData(0);
    // Keep the speakers silent so the mic does not echo.
    event.outputBuffer.getChannelData(0).fill(0);
    chunks.push(new Float32Array(input));
    let sum = 0;
    for (let i = 0; i < input.length; i += 2) sum += input[i] * input[i];
    const loud = Math.sqrt(sum / (input.length / 2));
    const now = performance.now();
    if (loud > 0.018) {
      spoke = true;
      quietSince = 0;
    } else if (spoke) {
      if (!quietSince) quietSince = now;
      else if (now - quietSince > 1400) onDone();
    }
    if (now - startedAt > 20_000) onDone();
  };
  source.connect(node);
  node.connect(ctx.destination);
  return {
    stop: () => {
      cleanup();
      if (!spoke) return null;
      const total = chunks.reduce((count, part) => count + part.length, 0);
      const merged = new Float32Array(total);
      let at = 0;
      for (const part of chunks) {
        merged.set(part, at);
        at += part.length;
      }
      return { audio: bytesToBase64(encodeWav(merged, rate)), mime: "audio/wav" };
    },
    cancel: cleanup,
  };
}

const SUGGESTIONS_TEST = [
  "Give me a hint",
  "Explain the problem in simple words",
  "Why is my test failing?",
  "मुझे हिंदी में संकेत दो",
];

const SUGGESTIONS_HOME = [
  "What is Skill Doctor?",
  "How do the levels work?",
  "How do I get a certificate?",
  "मुझे हिंदी में समझाओ",
];

const ICON_BTN =
  "grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/12 text-white/75 transition-colors hover:bg-white/[0.08] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 disabled:opacity-50";

/**
 * Crazy Doctor: a chat helper that lives on the page. It gives hints in Hindi
 * and English, speaks its answers aloud and answers questions about the site.
 * The API key stays on the server; this widget only talks to /api/chat and /api/tts.
 */
export function CrazyDoctor({ context, openSignal = 0 }: CrazyDoctorProps) {
  const [open, setOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [messages, setMessages] = useState<DoctorMessage[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [lang, setLang] = useState<DoctorLang>("auto");
  const [voiceOn, setVoiceOn] = useState(true);
  const [listening, setListening] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [speaking, setSpeaking] = useState<"idle" | "loading" | "playing">("idle");
  const [micSupported, setMicSupported] = useState(false);
  const [voiceLeft, setVoiceLeft] = useState<number | null>(null);

  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const micRef = useRef<MicSession | null>(null);
  const transcribingRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const busyRef = useRef(false);
  const messagesRef = useRef<DoctorMessage[]>([]);

  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    setMicSupported(
      Boolean(getSpeechRecognition()) || Boolean(navigator.mediaDevices?.getUserMedia),
    );
    void api.voiceUsage()
      .then((data) => setVoiceLeft(data.remaining))
      .catch(() => undefined);
    return () => {
      const session = micRef.current;
      micRef.current = null;
      try {
        session?.recognition?.stop();
      } catch {
        // Already stopped.
      }
      session?.recorder?.cancel();
      sourceRef.current?.stop();
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, busy, open]);

  const stopVoice = () => {
    try {
      sourceRef.current?.stop();
    } catch {
      // Already stopped.
    }
    sourceRef.current = null;
    window.speechSynthesis?.cancel();
    setSpeaking("idle");
  };

  /** Speak text with the AI voice. Falls back to the browser voice. */
  const speak = async (text: string) => {
    stopVoice();
    setSpeaking("loading");
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new AudioContext();
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") await ctx.resume();
      const { audio, mime } = await api.tts(text);
      const buffer = pcmToBuffer(ctx, base64ToBytes(audio), mime);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.onended = () => {
        if (sourceRef.current === source) {
          sourceRef.current = null;
          setSpeaking("idle");
        }
      };
      sourceRef.current = source;
      setSpeaking("playing");
      source.start();
    } catch {
      setSpeaking("idle");
      // Browser voice as a backup.
      try {
        if (!window.speechSynthesis) return;
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = /[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN";
        utterance.rate = 0.98;
        window.speechSynthesis.speak(utterance);
      } catch {
        // No voice here. The text answer is still shown.
      }
    }
  };

  const send = async (raw: string) => {
    const text = raw.trim();
    if (!text || busyRef.current) return;

    // Start audio inside the click or key press, before any network wait.
    if (voiceOn) {
      try {
        if (!audioCtxRef.current && typeof AudioContext !== "undefined") {
          audioCtxRef.current = new AudioContext();
        }
        if (audioCtxRef.current?.state === "suspended") void audioCtxRef.current.resume();
      } catch {
        // Voice is optional.
      }
    }

    const history = [...messagesRef.current, { role: "user" as const, text }].slice(-14);
    setMessages(history);
    setInput("");
    setError("");
    busyRef.current = true;
    setBusy(true);

    try {
      const data = await api.chat({ messages: history, lang, context });
      const reply = data.reply.trim() || "I could not find an answer. Try again.";
      setMessages((prev) => [...prev, { role: "doctor", text: reply }]);
      if (voiceOn) void speak(reply);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Crazy Doctor cannot answer now. Try again.");
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(input);
  };

  // The "Ask AI" button on the test screen opens the chat. On a fresh chat it
  // starts with one friendly message, so the learner sees where to begin.
  const lastSignal = useRef(0);
  useEffect(() => {
    if (openSignal <= 0 || openSignal === lastSignal.current) return;
    lastSignal.current = openSignal;
    setOpen(true);
    if (messagesRef.current.length === 0) {
      void send("Can you help me with this challenge?");
    } else {
      window.setTimeout(() => inputRef.current?.focus(), 60);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openSignal]);

  /** Send a saved recording to the server and ask Crazy Doctor with the words it hears. */
  const transcribeAndSend = async (audio: string, mime: string) => {
    transcribingRef.current = true;
    setTranscribing(true);
    setError("");
    try {
      const { text: heard, remaining } = await api.stt(audio, mime);
      if (typeof remaining === "number") setVoiceLeft(remaining);
      await send(heard);
    } catch (err) {
      if (err instanceof Error && /voice requests for today/.test(err.message)) setVoiceLeft(0);
      setError(
        err instanceof Error ? err.message : "I could not hear your voice. Tap the mic and try again.",
      );
    } finally {
      transcribingRef.current = false;
      setTranscribing(false);
    }
  };

  /** End one mic session: use the live words, or send the recording to the server. */
  const finishMic = async () => {
    const session = micRef.current;
    if (!session || session.ended) return;
    const wasStarting = session.mode === "starting";
    session.ended = true;
    micRef.current = null;
    setListening(false);
    try {
      session.recognition?.stop();
    } catch {
      // Already stopped.
    }
    const recording = session.recorder?.stop() ?? null;
    const finalText = session.finalText.trim();
    if (finalText) {
      await send(finalText);
      return;
    }
    if (recording) {
      await transcribeAndSend(recording.audio, recording.mime);
      return;
    }
    if (wasStarting) return;
    const code = session.errorCode;
    if (code === "not-allowed" || code === "service-not-allowed") {
      setError("Microphone permission is blocked. Allow the microphone and try again.");
    } else if (code === "no-speech" || !code) {
      setError("I did not hear anything. Tap the mic and speak again.");
    } else {
      setError("I could not hear your voice. Tap the mic and try again, or type your question.");
    }
  };

  /** Start one mic session: record in the page first, else use the browser's own speech service. */
  const startListening = async (session: MicSession) => {
    const recorder = await startBackupRecorder(
      () => {
        if (micRef.current === session) void finishMic();
      },
      () => session.ended,
    );
    if (session.ended) {
      recorder?.cancel();
      return;
    }
    if (recorder) {
      session.mode = "recording";
      session.recorder = recorder;
      return;
    }
    const Recognition = getSpeechRecognition();
    if (!Recognition) {
      session.ended = true;
      micRef.current = null;
      setListening(false);
      setError("The microphone could not start. Allow the microphone for this site and try again.");
      return;
    }
    try {
      const recognition = new Recognition();
      recognition.lang = lang === "hi" ? "hi-IN" : "en-IN";
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;
      recognition.onresult = (event) => {
        let interim = "";
        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result[0]?.transcript ?? "";
          if (result.isFinal) session.finalText += transcript;
          else interim += transcript;
        }
        setInput(session.finalText || interim);
      };
      recognition.onerror = (event) => {
        session.errorCode = event.error ?? "unknown";
      };
      recognition.onend = () => {
        if (micRef.current === session) void finishMic();
      };
      session.mode = "speech";
      session.recognition = recognition;
      recognition.start();
    } catch {
      session.ended = true;
      micRef.current = null;
      setListening(false);
      setError("The microphone could not start. Try again.");
    }
  };

  const toggleMic = () => {
    if (transcribingRef.current) return;
    if (!listening && voiceLeft === 0) {
      setError("You have used all 3 voice requests for today. Try again tomorrow.");
      return;
    }
    if (listening) {
      void finishMic();
      return;
    }
    setError("");
    stopVoice();
    const session: MicSession = {
      mode: "starting",
      recognition: null,
      finalText: "",
      errorCode: null,
      recorder: null,
      ended: false,
    };
    micRef.current = session;
    setListening(true);
    void startListening(session);
  };

  const toggleOpen = () => {
    setOpen((prev) => {
      const next = !prev;
      if (next) window.setTimeout(() => inputRef.current?.focus(), 60);
      else {
        if (micRef.current) void finishMic();
        stopVoice();
      }
      return next;
    });
  };

  const isTestPage = context.page === "test" || context.page === "solution";
  const suggestions = isTestPage ? SUGGESTIONS_TEST : SUGGESTIONS_HOME;
  const showSuggestions = messages.length === 0 && !busy;

  return (
    <>
      {/* Floating button */}
      <button
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-label={open ? "Close Crazy Doctor" : "Open Crazy Doctor, your study helper"}
        className={cn(
          "group fixed right-4 bottom-4 z-40 flex h-14 items-center gap-2.5 rounded-full border border-orange-300/30 bg-[#0c0705]/95 pl-1.5 pr-4 text-sm font-medium text-white shadow-[0_16px_44px_-10px_rgba(0,0,0,0.85),0_0_30px_-8px_rgba(255,140,50,0.55)] backdrop-blur transition-[transform,border-color] duration-200 hover:-translate-y-0.5 hover:border-orange-300/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 motion-reduce:transition-none",
          open && "hidden",
        )}
      >
        <DoctorAvatar className="h-11 w-11 ring-1 ring-orange-300/35 transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none" />
        <span className="whitespace-nowrap">Crazy Doctor</span>
      </button>

      {/* Chat panel */}
      <section
        aria-label="Crazy Doctor chat"
        className={cn(
          "fixed right-3 bottom-3 z-40 flex h-[min(600px,calc(100svh-1.5rem))] w-[calc(100vw-1.5rem)] max-w-[392px] flex-col overflow-hidden rounded-2xl border border-white/12 bg-[#0e0906]/97 text-white shadow-[0_24px_70px_-18px_rgba(0,0,0,0.9)] backdrop-blur-xl",
          !open && "hidden",
        )}
      >
        <header className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
          <DoctorAvatar className="h-10 w-10 ring-1 ring-orange-300/35" />
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-[17px] font-semibold leading-6 tracking-tight">
              Crazy Doctor
            </h2>
            <p className="truncate text-[12px] leading-4 text-white/55">
              Your AI tutor · Hints in Hindi & English
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAboutOpen(true)}
            aria-label="Who is Crazy Doctor?"
            title="Who is Crazy Doctor?"
            className={ICON_BTN}
          >
            <span aria-hidden className="text-[13px] font-semibold leading-none">
              ?
            </span>
          </button>
          <button
            type="button"
            onClick={() => setVoiceOn((prev) => !prev)}
            aria-pressed={voiceOn}
            aria-label={voiceOn ? "Turn spoken answers off" : "Turn spoken answers on"}
            title={voiceOn ? "Spoken answers: on" : "Spoken answers: off"}
            className={cn(ICON_BTN, voiceOn && "border-orange-300/50 bg-orange-400/15 text-orange-100")}
          >
            <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M2.5 6.2h2.2L7.8 3.6v8.8L4.7 9.8H2.5z" />
              <path d="M10.2 5.6a3.2 3.2 0 0 1 0 4.8" />
              {voiceOn ? <path d="M12 3.8a5.4 5.4 0 0 1 0 8.4" /> : <path d="M10.8 6.2l3 3.6M13.8 6.2l-3 3.6" />}
            </svg>
          </button>
          <button type="button" onClick={toggleOpen} aria-label="Close Crazy Doctor" className={ICON_BTN}>
            <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden>
              <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
            </svg>
          </button>
        </header>

        {/* Language row */}
        <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-2">
          <span className="text-[12px] leading-4 text-white/55">Answer language</span>
          <div role="group" aria-label="Answer language" className="flex rounded-full border border-white/12 p-0.5">
            {(
              [
                { id: "auto", label: "Auto" },
                { id: "en", label: "English" },
                { id: "hi", label: "हिंदी" },
              ] as { id: DoctorLang; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={lang === item.id}
                onClick={() => setLang(item.id)}
                className={cn(
                  "h-7 rounded-full px-2.5 text-[12px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300",
                  lang === item.id ? "bg-orange-300 text-[#1c0d02]" : "text-white/65 hover:text-white",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto px-4 py-3" aria-live="polite">
          {messages.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-3 text-[14px] leading-6 text-white/75">
              <p className="flex items-center gap-2 font-medium text-white">
                <DoctorAvatar className="h-7 w-7" />
                Namaste! I am Crazy Doctor.
              </p>
              <p className="mt-1">
                I help with this problem and with Skill Doctor. I give hints, not full answers.
                {isTestPage ? " Ask in English or Hindi, by text or by voice." : " Ask in English or Hindi."}
              </p>
              <button
                type="button"
                onClick={() => setAboutOpen(true)}
                className="mt-2 rounded text-[13px] font-medium text-orange-200 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
              >
                Who is Crazy Doctor?
              </button>
            </div>
          ) : null}

          {messages.map((message, index) => (
            <div
              key={`${message.role}-${index}`}
              className={cn(
                "flex items-start gap-2",
                message.role === "user" ? "justify-end" : "justify-start",
              )}
            >
              {message.role === "doctor" ? (
                <DoctorAvatar className="mt-1 h-7 w-7" />
              ) : null}
              <p
                className={cn(
                  "max-w-[84%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2.5 text-[14px] leading-6",
                  message.role === "user"
                    ? "rounded-br-md bg-orange-400/20 text-orange-50"
                    : "rounded-bl-md border border-white/10 bg-white/[0.06] text-white/90",
                )}
              >
                {message.text}
              </p>
            </div>
          ))}

          {busy ? (
            <p className="text-[13px] leading-5 text-white/55">Crazy Doctor is thinking…</p>
          ) : null}

          {speaking === "loading" ? (
            <p className="text-[12px] leading-5 text-white/45">Getting the voice ready…</p>
          ) : null}

          {error ? (
            <p role="alert" className="rounded-xl border border-rose-300/25 bg-rose-400/10 px-3 py-2 text-[13px] leading-5 text-rose-100">
              {error}
            </p>
          ) : null}

          {showSuggestions ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => void send(suggestion)}
                  className="rounded-full border border-white/15 px-3 py-1.5 text-[13px] leading-5 text-white/80 transition-colors hover:border-orange-300/60 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {/* Composer */}
        <form onSubmit={submit} className="border-t border-white/10 px-3 pb-3 pt-2.5">
          <div className="flex items-end gap-2">
            <label htmlFor="crazy-doctor-input" className="sr-only">
              Ask Crazy Doctor
            </label>
            <textarea
              id="crazy-doctor-input"
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  void send(input);
                }
              }}
              maxLength={1000}
              placeholder={
                listening
                  ? "Listening… speak now"
                  : transcribing
                    ? "Turning your voice into text…"
                    : "Ask for a hint…"
              }
              className="max-h-24 min-h-11 flex-1 resize-none rounded-xl border border-white/12 bg-black/40 px-3 py-2.5 text-[14px] leading-5 text-white outline-none transition placeholder:text-white/35 focus:border-orange-300/60 focus:ring-2 focus:ring-orange-300/20"
            />
            <button
              type="button"
              onClick={toggleMic}
              disabled={transcribing || voiceLeft === 0}
              aria-pressed={listening}
              aria-busy={transcribing}
              aria-label={listening ? "Stop listening" : transcribing ? "Turning your voice into text" : "Ask by voice"}
              title={micSupported ? (listening ? "Stop listening" : transcribing ? "Turning your voice into text" : "Ask by voice (Hindi or English)") : "Voice input is not supported in this browser"}
              className={cn(
                "grid h-11 w-11 shrink-0 place-items-center rounded-xl border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300 disabled:cursor-not-allowed",
                listening
                  ? "border-rose-300/60 bg-rose-400/20 text-rose-100"
                  : transcribing
                    ? "border-orange-300/50 bg-orange-400/15 text-orange-100"
                    : "border-white/12 bg-white/[0.04] text-white/75 hover:border-orange-300/50 hover:text-white",
                !micSupported && "opacity-50",
              )}
            >
              <svg viewBox="0 0 16 16" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <rect x="5.8" y="1.8" width="4.4" height="7.4" rx="2.2" />
                <path d="M3.4 7.6a4.6 4.6 0 0 0 9.2 0M8 12.2v2M5.6 14.2h4.8" />
              </svg>
            </button>
            <button
              type="submit"
              disabled={busy || !input.trim()}
              aria-label="Send message"
              className="btn-primary h-11 w-11 shrink-0 px-0 text-sm disabled:cursor-not-allowed disabled:opacity-45"
            >
              <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M2.5 8h10.5M9 3.8L13.2 8 9 12.2" />
              </svg>
            </button>
          </div>
          <p className="mt-2 text-[11px] leading-4 text-white/40">
            Crazy Doctor gives hints only. For the full answer, open the Solution page. It ends your
            rank for that question.
          </p>
          {voiceLeft !== null ? (
            <p className="mt-1 text-[11px] leading-4 text-white/40">
              Voice requests left today: {voiceLeft} of 3
            </p>
          ) : null}
        </form>
      </section>

      {aboutOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setAboutOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="doctor-about-heading"
            className="frag relative w-full max-w-[420px] rounded-2xl px-6 pb-6 pt-7 text-center text-white"
          >
            <button
              type="button"
              onClick={() => setAboutOpen(false)}
              aria-label="Close"
              className="absolute right-4 top-4 grid h-9 w-9 place-items-center rounded-full border border-white/12 text-white/70 transition-colors hover:bg-white/[0.07] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-300"
            >
              <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
              </svg>
            </button>
            <DoctorAvatar className="mx-auto h-24 w-24 ring-2 ring-orange-300/35" />
            <h2
              id="doctor-about-heading"
              className="mt-4 font-display text-2xl font-medium leading-8"
            >
              Who is Crazy Doctor?
            </h2>
            <p className="mt-1 text-[15px] font-medium leading-6 text-orange-200">
              Crazy Doctor, your AI tutor
            </p>
            <p className="mt-4 text-[15px] leading-7 text-white/70">
              Crazy Doctor is a study helper built for Skill Doctor. It looks at the problem on your
              screen and helps you find the next step when coding gets hard. It gives hints in
              English or Hindi, and it can speak its answers aloud.
            </p>
            <button
              type="button"
              onClick={() => setAboutOpen(false)}
              className="btn-primary mt-6 h-12 w-full px-5 text-[15px]"
            >
              Got it
            </button>
          </div>
        </div>
      ) : null}
    </>
  );
}

/** Crazy Doctor, the doctor kid mascot, in a round frame. */
function DoctorAvatar({ className }: { className?: string }) {
  return (
    <img
      src="/brand/crazy-doctor.webp"
      alt=""
      aria-hidden="true"
      draggable={false}
      className={cn("shrink-0 rounded-full bg-black object-cover", className)}
    />
  );
}
