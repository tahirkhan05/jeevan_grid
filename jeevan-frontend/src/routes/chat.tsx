import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, useCallback, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowUp,
  Brain,
  Heart,
  MessageSquarePlus,
  Mic,
  MicOff,
  PanelLeftClose,
  PanelLeftOpen,
  Trash2,
  Volume2,
  VolumeX,
} from "lucide-react";
import type { Message, Thread } from "@/components/chat/types";

export const Route = createFileRoute("/chat")({
  head: () => ({
    meta: [{ title: "Health Agent — Jeevan" }],
  }),
  component: ChatPage,
});

const OFFLINE_API = "http://localhost:8001";

const INITIAL_GREETING =
  "Hello! I'm Jeevan, your health screening assistant.\n\nPlease describe what you or your family member is experiencing. What is the main health concern?";

type SessionThread = Thread & { sessionId: string; stage: string };

function makeThread(id: string, sessionId: string): SessionThread {
  return {
    id,
    title: "Health screening",
    preview: "Describe your symptoms…",
    updatedAt: "Just now",
    messages: [{ id: "greeting", role: "assistant", text: INITIAL_GREETING }],
    sessionId,
    stage: "greeting",
  };
}

function ChatPage() {
  const [threads, setThreads] = useState<SessionThread[]>(() => {
    const id = crypto.randomUUID();
    return [makeThread(id, crypto.randomUUID())];
  });
  const [activeId, setActiveId] = useState<string>(() => threads[0].id);
  const [input, setInput] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [sending, setSending] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);
  const [recording, setRecording] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const active = threads.find((t) => t.id === activeId) ?? threads[0];

  // Scroll to bottom whenever messages change or thread switches
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [active?.messages.length, activeId, sending]);

  useEffect(() => {
    inputRef.current?.focus();
  }, [activeId]);

  // ── Play TTS audio from backend ─────────────────────────────────────────
  const playTTS = useCallback(async (sessionId: string) => {
    if (!ttsEnabled) return;
    try {
      const res = await fetch(`${OFFLINE_API}/chat/tts/${sessionId}`);
      if (!res.ok) return;
      const blob = await res.blob();
      if (blob.size < 100) return; // empty
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.play().catch(() => {});
      audio.onended = () => URL.revokeObjectURL(url);
    } catch {
      // TTS not available — silent fail
    }
  }, [ttsEnabled]);

  // ── Send a message ───────────────────────────────────────────────────────
  async function send(text: string) {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    setSending(true);

    const currentThread = threads.find((t) => t.id === activeId);
    if (!currentThread) { setSending(false); return; }

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", text: trimmed };
    setThreads((prev) =>
      prev.map((t) =>
        t.id === activeId
          ? { ...t, messages: [...t.messages, userMsg], preview: trimmed, updatedAt: "Just now" }
          : t,
      ),
    );
    setInput("");

    try {
      const res = await fetch(`${OFFLINE_API}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          session_id: currentThread.sessionId,
          language: "en",
        }),
      });

      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const replyText: string = data.reply ?? "I'm processing your request…";
      const newStage: string = data.stage ?? currentThread.stage;

      const reply: Message = { id: crypto.randomUUID(), role: "assistant", text: replyText };

      setThreads((prev) =>
        prev.map((t) => {
          if (t.id !== activeId) return t;
          const updated: SessionThread = {
            ...t,
            messages: [...t.messages, reply],
            stage: newStage,
            // Auto-title from first user message
            title: t.title === "Health screening" ? trimmed.slice(0, 45) : t.title,
          };
          return updated;
        }),
      );

      // Play TTS for the reply
      if (data.tts_available) {
        await playTTS(currentThread.sessionId);
      }
    } catch {
      const reply: Message = {
        id: crypto.randomUUID(),
        role: "assistant",
        text: "I couldn't reach the screening service. Please make sure Jeevan is running, or call **+1 586-325-4578** for urgent help.",
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeId ? { ...t, messages: [...t.messages, reply] } : t,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    send(input);
  }

  // ── STT: record from mic ─────────────────────────────────────────────────
  async function startRecording() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
      audioChunksRef.current = [];
      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const formData = new FormData();
        formData.append("audio", blob, "audio.webm");
        formData.append("language", "en");
        try {
          const res = await fetch(`${OFFLINE_API}/chat/stt`, {
            method: "POST",
            body: formData,
          });
          const data = res.ok ? await res.json() : null;
          if (data?.text) {
            setInput(data.text);
            inputRef.current?.focus();
          }
        } catch {
          // STT unavailable — just leave input empty
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setRecording(true);
    } catch {
      // Mic permission denied
    }
  }

  function stopRecording() {
    mediaRecorderRef.current?.stop();
    mediaRecorderRef.current = null;
    setRecording(false);
  }

  // ── New thread ───────────────────────────────────────────────────────────
  function newThread() {
    const id = crypto.randomUUID();
    const sessionId = crypto.randomUUID();
    setThreads((prev) => [makeThread(id, sessionId), ...prev]);
    setActiveId(id);
  }

  function deleteThread(id: string) {
    setThreads((prev) => {
      const next = prev.filter((t) => t.id !== id);
      if (id === activeId && next[0]) setActiveId(next[0].id);
      return next;
    });
  }

  const isDone = active?.stage === "done";

  return (
    <div className="relative flex min-h-screen">
      {/* ── Sidebar ── */}
      <aside
        className={`${sidebarOpen ? "w-72" : "w-0"} sticky top-0 hidden h-screen shrink-0 overflow-hidden transition-[width] duration-300 md:block`}
      >
        <div className="glass m-3 mr-0 flex h-[calc(100vh-1.5rem)] flex-col rounded-3xl p-4">
          {/* Logo + back */}
          <div className="mb-4 flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-jeevan">
                <Heart className="h-4 w-4 text-green-900" fill="currentColor" />
              </div>
              <span className="font-display text-lg italic text-jeevan">Jeevan</span>
            </div>
            <Link
              to="/patient"
              className="inline-flex items-center gap-1 rounded-xl glass-card px-2.5 py-1.5 text-xs font-semibold text-muted-foreground hover:text-foreground transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Link>
          </div>

          <button
            onClick={newThread}
            className="mb-4 flex items-center justify-center gap-2 rounded-2xl bg-jeevan px-4 py-2.5 text-sm font-semibold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01]"
          >
            <MessageSquarePlus className="h-4 w-4" />
            New screening
          </button>

          <div className="-mr-2 flex-1 overflow-y-auto pr-2">
            <p className="px-2 pb-2 pt-1 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Recent
            </p>
            <ul className="space-y-1.5">
              {threads.map((t) => {
                const isActive = t.id === activeId;
                return (
                  <li key={t.id} className="group relative">
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => setActiveId(t.id)}
                      onKeyDown={(e) =>
                        (e.key === "Enter" || e.key === " ") && setActiveId(t.id)
                      }
                      className={`cursor-pointer rounded-2xl border px-3 py-2.5 transition ${
                        isActive
                          ? "border-emerald-300/40 bg-emerald-50/40"
                          : "border-transparent hover:bg-white/10"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium">{t.title}</div>
                          <div className="truncate text-xs text-muted-foreground">{t.preview}</div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => { e.stopPropagation(); deleteThread(t.id); }}
                          aria-label="Delete"
                          className="rounded-md p-1 text-muted-foreground opacity-0 transition hover:text-foreground group-hover:opacity-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </aside>

      {/* ── Main ── */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-10 flex items-center justify-between px-4 py-3 md:px-6">
          <div className="glass flex items-center gap-2 rounded-2xl px-3 py-2">
            <button
              onClick={() => setSidebarOpen((v) => !v)}
              className="hidden rounded-lg p-1.5 text-muted-foreground transition hover:text-foreground md:inline-flex"
              aria-label="Toggle sidebar"
            >
              {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
            </button>
            {/* Mobile back button — sidebar not visible on mobile */}
            <Link to="/patient" className="md:hidden inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground transition">
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </Link>
            <span className="text-sm font-medium truncate max-w-[180px]">{active?.title}</span>
          </div>

          <div className="flex items-center gap-2">
            {/* TTS toggle */}
            <button
              onClick={() => setTtsEnabled((v) => !v)}
              aria-label={ttsEnabled ? "Mute voice" : "Enable voice"}
              className="glass-card flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition hover:scale-[1.02]"
            >
              {ttsEnabled
                ? <><Volume2 className="h-3.5 w-3.5 text-emerald-600" /><span className="text-emerald-700 hidden sm:inline">Voice on</span></>
                : <><VolumeX className="h-3.5 w-3.5 text-muted-foreground" /><span className="text-muted-foreground hidden sm:inline">Voice off</span></>
              }
            </button>

            <div className="glass flex items-center gap-2 rounded-full px-3 py-1.5 text-xs text-muted-foreground">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Health Agent
            </div>
          </div>
        </header>

        <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 pb-36 pt-6 md:px-10">
          <div className="mx-auto max-w-3xl space-y-6">
            {active?.messages.map((m) => (
              <AgentBubble key={m.id} message={m as Message} />
            ))}
            {sending && <TypingIndicator />}
            {/* Scroll anchor — always at the bottom */}
            <div ref={bottomRef} className="h-1" />
          </div>
        </div>

        {/* ── Composer ── */}
        <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 px-4 pb-6 md:left-72 md:px-10">
          {isDone ? (
            <div className="pointer-events-auto mx-auto max-w-3xl">
              <button
                onClick={newThread}
                className="w-full flex items-center justify-center gap-2 rounded-3xl bg-jeevan py-4 text-sm font-bold text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.01]"
              >
                <MessageSquarePlus className="h-4 w-4" />
                Start a new screening
              </button>
            </div>
          ) : (
            <form onSubmit={onSubmit} className="pointer-events-auto mx-auto max-w-3xl">
              <div className="glass-strong relative flex items-end gap-2 rounded-3xl p-2 pl-4">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send(input);
                    }
                  }}
                  rows={1}
                  placeholder="Describe symptoms or answer the question above…"
                  className="max-h-40 min-h-[44px] flex-1 resize-none bg-transparent py-3 text-sm placeholder:text-muted-foreground/60 focus:outline-none"
                />

                {/* Mic button */}
                <button
                  type="button"
                  onClick={recording ? stopRecording : startRecording}
                  aria-label={recording ? "Stop recording" : "Start voice input"}
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl transition hover:scale-[1.05] ${
                    recording
                      ? "bg-red-500 text-white animate-pulse"
                      : "glass-card text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {recording ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
                </button>

                {/* Send button */}
                <button
                  type="submit"
                  disabled={!input.trim() || sending}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-jeevan text-green-900 shadow-[var(--shadow-glow-sm)] transition hover:scale-[1.03] disabled:opacity-40"
                  aria-label="Send"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-2 text-center text-[11px] text-muted-foreground/70">
                Screening tool only · Not a diagnosis · Emergency? Call +1 586-325-4578
              </p>
            </form>
          )}
        </div>
      </section>
    </div>
  );
}

function AgentBubble({ message }: { message: Message }) {
  const isUser = message.role === "user";
  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="glass-strong max-w-[80%] rounded-3xl rounded-tr-lg px-5 py-3 text-sm leading-relaxed">
          {message.text}
        </div>
      </div>
    );
  }
  const html = message.text
    .replace(/\*\*(.*?)\*\*/g, "<strong>$1</strong>")
    .replace(/_(.*?)_/g, "<em>$1</em>")
    .replace(/\n/g, "<br/>");
  return (
    <div className="flex gap-3">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-jeevan shadow-[var(--shadow-glow-sm)]">
        <Brain className="h-4 w-4 text-green-900" />
      </div>
      <div
        className="max-w-[85%] text-[15px] leading-relaxed text-foreground/95"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex gap-3">
      <div className="mt-1 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-jeevan shadow-[var(--shadow-glow-sm)]">
        <Brain className="h-4 w-4 text-green-900" />
      </div>
      <div className="flex items-center gap-1.5 pt-2">
        {[0, 150, 300].map((delay) => (
          <span
            key={delay}
            className="h-2 w-2 rounded-full bg-emerald-400 animate-bounce"
            style={{ animationDelay: `${delay}ms` }}
          />
        ))}
      </div>
    </div>
  );
}
