"use client";

import { AppLink } from "@/components/AppLink";
import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import {
  DIFFICULTIES,
  PERMISSIONS,
  STAGES,
  SUBJECTS,
  isAllowedSubject,
  stageLabel,
  subjectEmoji,
  subjectLabel,
  type AppState,
  type ChatMessage,
  type Character,
  type Kid,
  type Puzzle,
  type SubjectId,
} from "@/lib/constants";
import { getSpeechRecognition, speakText, stopSpeaking, type SpeechRecognitionLike } from "@/lib/speech";

type AvatarMode = "idle" | "listening" | "thinking" | "talking";
type Tab = "chat" | "puzzles" | "progress";
type Feedback = { correct: boolean; explanation: string; xpEarned: number };

function clock(value?: string) {
  return value ? new Date(value).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" }) : "";
}

export function PlayClient({ initial }: { initial: AppState }) {
  const [kids, setKids] = useState(initial.kids);
  const [puzzles, setPuzzles] = useState(initial.puzzles);
  const [selectedKidId, setSelectedKidId] = useState(initial.kids[0]?.id ?? "");
  const [characterId, setCharacterId] = useState<string>(initial.kids[0]?.characterId ?? "");
  const [subject, setSubject] = useState<SubjectId>("general");
  const [stage, setStage] = useState(initial.kids[0]?.stage ?? "early");
  const [difficulty, setDifficulty] = useState("all");
  const [tab, setTab] = useState<Tab>("chat");
  const [messages, setMessages] = useState<ChatMessage[]>(() =>
    initial.messages.filter((message) => message.kidId === (initial.kids[0]?.id ?? "")).reverse(),
  );
  const [input, setInput] = useState("");
  const [avatarMode, setAvatarMode] = useState<AvatarMode>("idle");
  const [listening, setListening] = useState(false);
  const [recording, setRecording] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [usedAI, setUsedAI] = useState<boolean | null>(null);
  const [providerLabel, setProviderLabel] = useState<string | null>(null);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [puzzleCursor, setPuzzleCursor] = useState(0);
  const [generatedId, setGeneratedId] = useState<string | null>(null);
  const [voiceSupport, setVoiceSupport] = useState(true);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  const kid = kids.find((item) => item.id === selectedKidId) ?? kids[0] ?? null;
  const character = initial.characters.find((item) => item.id === characterId) ?? initial.characters.find((item) => item.isActive) ?? null;
  const visibleCharacters = kid?.characterSwitchEnabled
    ? initial.characters.filter((item) => item.isActive)
    : initial.characters.filter((item) => item.id === kid?.characterId && item.isActive);
  const enabledSubjects = SUBJECTS.filter((item) => !kid || isAllowedSubject(kid, item.id));

  const puzzlePool = useMemo(() => {
    if (!kid) return [];
    return puzzles.filter((puzzle) =>
      puzzle.isActive &&
      isAllowedSubject(kid, puzzle.subject) &&
      (subject === "general" || puzzle.subject === subject) &&
      (stage === "all" || puzzle.stage === stage) &&
      (difficulty === "all" || puzzle.difficulty === difficulty),
    );
  }, [puzzles, kid, subject, stage, difficulty]);

  const currentPuzzle: Puzzle | null = generatedId
    ? puzzles.find((puzzle) => puzzle.id === generatedId) ?? null
    : puzzlePool.length
      ? puzzlePool[puzzleCursor % puzzlePool.length]!
      : null;

  const kidAttempts = initial.attempts.filter((attempt) => attempt.kidId === kid?.id);
  const correctAttempts = kidAttempts.filter((attempt) => attempt.correct);
  const lastAssistant = [...messages].reverse().find((message) => message.role === "assistant");
  const bubbleText = avatarMode === "listening"
    ? "I'm listening… tell me your idea!"
    : avatarMode === "thinking"
      ? "Ooh, let me think about that…"
      : lastAssistant?.content ?? `Hi ${kid?.name ?? "explorer"}! I'm ${character?.name ?? "Buster"}. Tap the microphone or type a question and let's wonder together!`;

  function changeKid(id: string) {
    const selected = initial.kids.find((item) => item.id === id);
    setSelectedKidId(id);
    setCharacterId(selected?.characterId ?? initial.characters.find((item) => item.isActive)?.id ?? "");
    setStage(selected?.stage ?? "early");
    setSubject("general");
    setMessages(initial.messages.filter((message) => message.kidId === id).reverse());
    setGeneratedId(null);
    setFeedback(null);
    setAnswer("");
    setSuggestions([]);
    stopSpeaking();
  }

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, tab]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      recorderRef.current?.state === "recording" && recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      stopSpeaking();
    };
  }, []);

  function showNotice(text: string) {
    setNotice(text);
    setTimeout(() => setNotice(""), 4500);
  }

  async function sendMessage(text: string, source: "text" | "voice" = "text") {
    const trimmed = text.trim().slice(0, 1200);
    if (!kid || !trimmed || busy) return;
    if (!kid.aiChatEnabled) return showNotice("💬 AI chat is switched off by your parent.");
    if (source === "voice" && !kid.voiceInputEnabled) return showNotice("🎤 Microphone is switched off by your parent.");
    if (!isAllowedSubject(kid, subject)) return showNotice("This subject is switched off by your parent.");
    setBusy(true);
    setAvatarMode("thinking");
    setNotice("");
    const userMessage: ChatMessage = {
      id: `local-user-${messages.length}-${trimmed.length}`, adultId: initial.adult.id, kidId: kid.id,
      characterId: character?.id ?? null, role: "user", content: trimmed,
      subject, source, createdAt: new Date().toISOString(),
    };
    setMessages((previous) => [...previous, userMessage]);
    setInput("");
    try {
      const response = await fetch("/api/chat", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kidId: kid.id, message: trimmed, subject, stage, characterId: character?.id, source }),
      });
      const data = (await response.json()) as {
        reply?: string; error?: string; voiceEnabled?: boolean; suggestions?: string[]; usedAI?: boolean; provider?: string;
      };
      if (!response.ok || !data.reply) throw new Error(data.error ?? "No reply");
      const aiMessage: ChatMessage = {
        id: `local-ai-${messages.length + 1}-${data.reply.length}`, adultId: initial.adult.id, kidId: kid.id,
        characterId: character?.id ?? null, role: "assistant", content: data.reply,
        subject, source: "text", createdAt: new Date().toISOString(),
      };
      setMessages((previous) => [...previous, aiMessage]);
      setSuggestions(data.suggestions ?? []);
      setUsedAI(data.usedAI ?? false);
      setProviderLabel(data.provider ?? null);
      setKids((previous) => previous.map((item) => item.id === kid.id ? { ...item, xp: item.xp + 2 } : item));
      if (data.voiceEnabled && kid.voiceOutputEnabled) {
        const spoken = speakText(data.reply, character?.voicePitch ?? 1, () => setAvatarMode("idle"));
        setAvatarMode(spoken ? "talking" : "idle");
      } else {
        setAvatarMode("idle");
      }
    } catch (cause) {
      setAvatarMode("idle");
      showNotice(cause instanceof Error ? cause.message : "Could not reach your pal.");
    } finally {
      setBusy(false);
    }
  }

  async function startRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setVoiceSupport(false);
      return showNotice("Voice dictation isn't available in this browser. You can still type!");
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const recorder = new MediaRecorder(stream);
      recorderRef.current = recorder;
      chunksRef.current = [];
      recorder.ondataavailable = (event) => { if (event.data.size) chunksRef.current.push(event.data); };
      recorder.onstop = async () => {
        stream.getTracks().forEach((track) => track.stop());
        setRecording(false);
        setListening(false);
        setAvatarMode("thinking");
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || "audio/webm" });
        const form = new FormData();
        form.append("audio", blob, "speech.webm");
        try {
          const response = await fetch("/api/transcribe", { method: "POST", body: form });
          const data = (await response.json()) as { text?: string; error?: string };
          if (!response.ok || !data.text) throw new Error(data.error ?? "Could not hear that");
          await sendMessage(data.text, "voice");
        } catch {
          setAvatarMode("idle");
          showNotice("Could not transcribe the recording. Try typing your question instead.");
        }
      };
      recorder.start();
      setRecording(true);
      setListening(true);
      setAvatarMode("listening");
    } catch {
      showNotice("Microphone permission is needed for voice chat.");
    }
  }

  function startVoice() {
    if (!kid?.voiceInputEnabled) return showNotice("🎤 Microphone is switched off by your parent.");
    const recognition = getSpeechRecognition();
    if (!recognition) return void startRecording();
    recognitionRef.current?.stop();
    recognitionRef.current = recognition;
    recognition.onresult = (event) => {
      let interim = "";
      let final = "";
      for (let index = event.resultIndex; index < event.results.length; index++) {
        const result = event.results[index];
        const transcript = result?.[0]?.transcript ?? "";
        if (result?.isFinal) final += transcript;
        else interim += transcript;
      }
      if (interim) setInput(interim);
      if (final) {
        setInput("");
        setListening(false);
        setAvatarMode("idle");
        void sendMessage(final, "voice");
      }
    };
    recognition.onerror = () => {
      setListening(false);
      setAvatarMode("idle");
      showNotice("I couldn't hear that. Try again or type your question.");
    };
    recognition.onend = () => {
      setListening(false);
      setAvatarMode((mode) => (mode === "listening" ? "idle" : mode));
    };
    try {
      recognition.start();
      setListening(true);
      setAvatarMode("listening");
    } catch {
      void startRecording();
    }
  }

  function toggleVoice() {
    if (listening || recording) {
      recognitionRef.current?.stop();
      if (recorderRef.current?.state === "recording") recorderRef.current.stop();
      streamRef.current?.getTracks().forEach((track) => track.stop());
      setListening(false);
      setAvatarMode("idle");
    } else {
      startVoice();
    }
  }

  async function submitAnswer() {
    if (!kid || !currentPuzzle || !answer) return showNotice("Choose an answer first!");
    try {
      const response = await fetch("/api/puzzles/attempt", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kidId: kid.id, puzzleId: currentPuzzle.id, answer }),
      });
      const data = (await response.json()) as { correct?: boolean; explanation?: string; xpEarned?: number; error?: string };
      if (!response.ok || data.correct === undefined) throw new Error(data.error ?? "Could not check");
      setFeedback({ correct: data.correct, explanation: data.explanation ?? "", xpEarned: data.xpEarned ?? 0 });
      if (data.correct) {
        setKids((previous) => previous.map((item) => item.id === kid.id ? { ...item, xp: item.xp + (data.xpEarned ?? 0) } : item));
        speakText("Brilliant! You got it!", character?.voicePitch ?? 1);
      }
    } catch (cause) {
      showNotice(cause instanceof Error ? cause.message : "Could not check the answer");
    }
  }

  async function generatePuzzle() {
    if (!kid) return;
    if (!kid.puzzlesEnabled) return showNotice("Puzzles are switched off by your parent.");
    const puzzleSubject = subject === "general" ? "maths" : subject;
    try {
      const response = await fetch("/api/puzzles/generate", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kidId: kid.id, subject: puzzleSubject, stage: stage === "all" ? kid.stage : stage, difficulty: difficulty === "all" ? "explorer" : difficulty }),
      });
      const data = (await response.json()) as { puzzle?: Puzzle; error?: string };
      if (!response.ok || !data.puzzle) throw new Error(data.error ?? "Could not make a puzzle");
      setPuzzles((previous) => [data.puzzle!, ...previous]);
      setGeneratedId(data.puzzle.id);
      setAnswer("");
      setFeedback(null);
      setTab("puzzles");
      showNotice("✨ A brand new quest appeared!");
    } catch (cause) {
      showNotice(cause instanceof Error ? cause.message : "Could not make a puzzle");
    }
  }

  function submitChat(event: FormEvent) {
    event.preventDefault();
    void sendMessage(input);
  }

  const stageInfo = STAGES.find((item) => item.id === (stage === "all" ? kid?.stage : stage));
  const xpLevel = Math.floor((kid?.xp ?? 0) / 100) + 1;
  const xpProgress = (kid?.xp ?? 0) % 100;
  const permissionOn = kid ? PERMISSIONS.filter((permission) => kid[permission.key]).length : 0;

  if (!kid) {
    return (
      <main className="mx-auto max-w-xl px-6 py-20 text-center">
        <div className="glass-card p-10">
          <p className="text-5xl">🧒</p>
          <h1 className="font-display mt-4 text-3xl">Create an explorer first</h1>
          <p className="mt-3 muted">A grown-up needs to add a child profile before the kid zone opens.</p>
          <AppLink href="/manage/kids/new" className="btn btn-primary mt-6">＋ Create child profile</AppLink>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1500px] px-3 py-5 sm:px-6">
      <div className="glass-card mb-5 flex flex-wrap items-center gap-3 p-4">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🌟</span>
          <div><p className="font-display text-lg leading-tight">Kid Zone</p><p className="text-xs muted">Safe, curious &amp; just for you</p></div>
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <label className="text-xs font-extrabold uppercase tracking-wide muted" htmlFor="kid-select">Explorer</label>
          <select id="kid-select" className="select w-auto py-2" value={kid.id} onChange={(e) => changeKid(e.target.value)}>
            {kids.map((item) => <option key={item.id} value={item.id}>{item.name} · age {item.age}</option>)}
          </select>
          <span className="chip bg-amber-100 text-amber-800">⭐ {kid.xp} XP · Level {xpLevel}</span>
          <span className={`chip ${avatarMode === "listening" ? "bg-rose-100 text-rose-700" : avatarMode === "talking" ? "bg-emerald-100 text-emerald-700" : ""}`}>
            {avatarMode === "listening" ? "🎤 Listening" : avatarMode === "thinking" ? "💭 Thinking" : avatarMode === "talking" ? "🔊 Talking" : "✨ Ready"}
          </span>
        </div>
      </div>

      {notice && <div className="pop mb-4 rounded-2xl bg-amber-100 px-5 py-3 text-center text-sm font-bold text-amber-900">{notice}</div>}

      <div className="grid gap-5 lg:grid-cols-[250px_minmax(0,1fr)] xl:grid-cols-[250px_minmax(0,1fr)_300px]">
        <aside className="space-y-4">
          <div className="glass-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-widest text-purple-500">🎭 Choose a pal</p>
            <div className="mt-3 grid grid-cols-4 gap-1.5 lg:grid-cols-2 xl:grid-cols-2">
              {visibleCharacters.map((item) => (
                <button key={item.id} onClick={() => { if (kid.characterSwitchEnabled) setCharacterId(item.id); }} className={`rounded-2xl border-2 p-1.5 transition ${character?.id === item.id ? "border-purple-400 bg-purple-50" : "border-transparent bg-white hover:border-purple-200"}`}>
                  <img src={item.imageUrl} alt={item.name} className="mx-auto h-12 w-12 rounded-xl object-cover lg:h-16 lg:w-16" />
                  <p className="mt-1 text-center text-[10px] font-extrabold lg:text-xs">{item.name}</p>
                </button>
              ))}
            </div>
            {!kid.characterSwitchEnabled && <p className="mt-2 text-[11px] muted">🔒 Character choices locked by parent</p>}
          </div>

          <div className="glass-card p-4">
            <p className="text-xs font-extrabold uppercase tracking-widest text-purple-500">🔍 Filters</p>
            <p className="label mt-4">Subject</p>
            <div className="flex flex-wrap gap-1.5">
              {SUBJECTS.map((item) => {
                const allowed = enabledSubjects.some((entry) => entry.id === item.id);
                return (
                  <button key={item.id} disabled={!allowed} onClick={() => setSubject(item.id)} className={`pill-btn text-xs ${subject === item.id ? "active" : ""} ${!allowed ? "opacity-40 line-through" : ""}`}>{item.emoji} {item.label}</button>
                );
              })}
            </div>
            <label className="label mt-5" htmlFor="stage-filter">Stage of years</label>
            <select id="stage-filter" className="select text-sm" value={stage} onChange={(e) => setStage(e.target.value)}>
              <option value="all">All stages</option>
              {STAGES.map((item) => <option key={item.id} value={item.id}>{item.emoji} {item.ages} · {item.years}</option>)}
            </select>
            <p className="label mt-5">Difficulty</p>
            <div className="flex flex-wrap gap-1.5">
              <button className={`pill-btn text-xs ${difficulty === "all" ? "active" : ""}`} onClick={() => setDifficulty("all")}>All</button>
              {DIFFICULTIES.map((item) => <button key={item.id} className={`pill-btn text-xs ${difficulty === item.id ? "active" : ""}`} onClick={() => setDifficulty(item.id)}>{item.emoji} {item.label}</button>)}
            </div>
          </div>

          <div className="glass-card p-4 text-xs">
            <p className="font-extrabold text-purple-600">🛡️ Parent switches</p>
            <p className="mt-1 muted">{permissionOn} of {PERMISSIONS.length} features enabled for {kid.name}.</p>
            <AppLink href="/dashboard" className="btn btn-outline btn-sm mt-3 w-full">Grown-up area</AppLink>
          </div>
        </aside>

        <section className="space-y-4">
          <div className="glass-card relative overflow-hidden p-4 sm:p-6">
            <div className="absolute inset-0 opacity-60" style={{ background: `radial-gradient(circle at 50% 20%, ${character?.color ?? "#fcd34d"}55, transparent 60%)` }} />
            <div className="relative flex flex-col items-center">
              <div className="avatar-orbit grid h-52 w-52 place-items-center sm:h-60 sm:w-60">
                {avatarMode === "listening" && <><span className="pulse-ring" /><span className="pulse-ring delay" /></>}
                <img
                  src={character?.imageUrl ?? "/characters/buster.jpg"}
                  alt={`${character?.name ?? "Learning pal"} avatar`}
                  className={`relative z-10 h-44 w-44 rounded-[2rem] object-cover shadow-xl sm:h-52 sm:w-52 ${avatarMode === "talking" ? "avatar-talking" : "avatar-float"}`}
                />
              </div>
              <div className="speech-bubble mt-3 w-full max-w-2xl px-5 py-4 text-center text-sm font-bold leading-relaxed text-purple-900 sm:text-base">
                {avatarMode === "talking" && <span className="talking-bars mr-2 align-middle"><span /><span /><span /><span /></span>}
                {bubbleText}
              </div>
              <div className="mt-6 flex flex-wrap items-center justify-center gap-2 text-xs font-bold">
                <span className="chip" style={{ background: `${character?.color ?? "#fcd34d"}88` }}>{character?.name ?? "Pal"} · {character?.tagline}</span>
                <span className="chip">{subjectEmoji(subject)} {subjectLabel(subject)}</span>
                <span className="chip">{stageInfo?.emoji} {stageInfo?.ages ?? "All stages"}</span>
                <span className="chip">{usedAI === null ? "✨ AI ready" : usedAI ? "🤖 Live AI" : "📚 Offline tutor"}</span>
              </div>
            </div>
          </div>

          <div className="glass-card overflow-hidden">
            <div className="flex gap-1 overflow-x-auto bg-[#f3efff] p-1.5">
              {([
                { id: "chat", label: "💬 Talk", disabled: !kid.aiChatEnabled },
                { id: "puzzles", label: "🧩 Puzzles", disabled: !kid.puzzlesEnabled },
                { id: "progress", label: "⭐ Progress", disabled: false },
              ] as const).map((item) => (
                <button key={item.id} disabled={item.disabled} className={`tab-btn flex-1 text-sm ${tab === item.id ? "active" : ""} ${item.disabled ? "opacity-40" : ""}`} onClick={() => setTab(item.id)}>{item.label}</button>
              ))}
            </div>

            {tab === "chat" && (
              <div className="p-4">
                <div ref={scrollRef} className="scroll-area flex h-[360px] flex-col gap-3 overflow-y-auto rounded-2xl bg-white/60 p-4">
                  {messages.length === 0 && (
                    <div className="m-auto text-center">
                      <p className="text-4xl">💫</p>
                      <p className="font-display mt-2 text-lg">A fresh conversation!</p>
                      <p className="mt-1 text-sm muted">Ask anything curious, or tap a suggestion below.</p>
                    </div>
                  )}
                  {messages.map((message) => (
                    <div key={message.id} className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                      <div className={`chat-bubble fade-in ${message.role === "user" ? "bubble-kid" : "bubble-ai"}`}>
                        {message.role === "assistant" && <span className="mr-1">{character?.name === "Nova" ? "🦉" : character?.name === "Pip" ? "🤖" : character?.name === "Ember" ? "🐲" : "🦊"}</span>}
                        {message.content}
                        <span className={`mt-1 block text-[10px] ${message.role === "user" ? "text-purple-100" : "text-purple-400"}`}>{message.source === "voice" ? "🎤 " : ""}{clock(message.createdAt)}</span>
                      </div>
                    </div>
                  ))}
                  {busy && <div className="chat-bubble bubble-ai w-fit fade-in">💭 thinking…</div>}
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {(suggestions.length ? suggestions : ["Why is the sky blue?", "Give me a maths puzzle", "Tell me a story", "What is a noun?"]).slice(0, 4).map((suggestion) => (
                    <button key={suggestion} className="pill-btn text-xs" onClick={() => void sendMessage(suggestion)}>{suggestion}</button>
                  ))}
                </div>
                <form onSubmit={submitChat} className="mt-3 flex items-center gap-2">
                  <button type="button" onClick={toggleVoice} disabled={!kid.voiceInputEnabled || busy} className={`btn h-12 w-12 shrink-0 !p-0 text-xl ${listening || recording ? "bg-rose-500 text-white shadow-lg shadow-rose-200" : "btn-sunny"}`} title={kid.voiceInputEnabled ? "Talk to your pal" : "Microphone switched off"}>
                    {listening || recording ? "⏹" : "🎤"}
                  </button>
                  <input className="input" disabled={!kid.aiChatEnabled || busy} value={input} onChange={(e) => setInput(e.target.value)} placeholder={kid.aiChatEnabled ? "Type a question or tap the microphone…" : "AI chat is switched off"} />
                  <button className="btn btn-primary h-12 shrink-0 !px-5" disabled={!kid.aiChatEnabled || busy || !input.trim()}>Send</button>
                </form>
                <p className="mt-2 text-center text-[11px] muted">
                  {voiceSupport ? "🎤 Browser speech recognition + spoken answers; microphone recording fallback" : "⌨️ Voice recognition unavailable here — typing works perfectly"}
                  {kid.voiceOutputEnabled ? " · 🔊 Spoken answers on" : " · 🔇 Spoken answers off"}
                </p>
              </div>
            )}

            {tab === "puzzles" && (
              <div className="p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><h2 className="font-display text-2xl">Quest of the moment</h2><p className="text-xs muted">{puzzlePool.length} matching puzzles · {stageInfo?.label ?? "All stages"}</p></div>
                  <button className="btn btn-sunny btn-sm" onClick={() => void generatePuzzle()}>✨ Surprise me</button>
                </div>
                {currentPuzzle ? (
                  <div className="soft-card mt-4 p-5">
                    <div className="flex flex-wrap gap-1.5">
                      <span className="chip">{subjectEmoji(currentPuzzle.subject)} {subjectLabel(currentPuzzle.subject)}</span>
                      <span className="chip">{stageLabel(currentPuzzle.stage)}</span>
                      <span className="chip">🎯 {currentPuzzle.difficulty}</span>
                    </div>
                    <h3 className="font-display mt-4 text-xl">{currentPuzzle.title}</h3>
                    <p className="mt-2 text-base font-bold leading-relaxed">{currentPuzzle.prompt}</p>
                    <div className="mt-5 grid gap-2 sm:grid-cols-2">
                      {currentPuzzle.choices.map((choice) => (
                        <button key={choice} onClick={() => { setAnswer(choice); setFeedback(null); }} className={`rounded-2xl border-2 p-3 text-left text-sm font-bold transition ${answer === choice ? "border-purple-400 bg-purple-50 text-purple-800" : "border-slate-200 bg-white hover:border-purple-200"}`}>{choice}</button>
                      ))}
                    </div>
                    <div className="mt-5 flex flex-wrap gap-2">
                      <button className="btn btn-primary" onClick={() => void submitAnswer()} disabled={!answer}>✅ Check answer</button>
                      <button className="btn btn-outline" onClick={() => { setGeneratedId(null); setPuzzleCursor((cursor) => cursor + 1); setAnswer(""); setFeedback(null); }}>➡️ Next quest</button>
                    </div>
                    {feedback && (
                      <div className={`pop mt-4 rounded-2xl p-4 text-sm font-bold ${feedback.correct ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                        <p className="text-base">{feedback.correct ? `🎉 Brilliant! +${feedback.xpEarned} XP` : "🌱 Not quite — try again!"}</p>
                        <p className="mt-1 font-medium">{feedback.explanation}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="soft-card mt-4 p-10 text-center">
                    <p className="text-4xl">🔍</p>
                    <p className="font-display mt-3 text-xl">No quests match these filters</p>
                    <p className="mt-1 text-sm muted">Change a filter or generate a surprise puzzle.</p>
                  </div>
                )}
              </div>
            )}

            {tab === "progress" && (
              <div className="p-5">
                <h2 className="font-display text-2xl">{kid.name}&apos;s adventure</h2>
                <p className="text-sm muted">Stored progress from your family database.</p>
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                  {[
                    { emoji: "⭐", label: "Total XP", value: kid.xp },
                    { emoji: "🧩", label: "Quests tried", value: kidAttempts.length },
                    { emoji: "🎯", label: "Accuracy", value: `${kidAttempts.length ? Math.round((correctAttempts.length / kidAttempts.length) * 100) : 0}%` },
                  ].map((stat) => (
                    <div key={stat.label} className="stat-card p-4 text-center"><p className="text-2xl">{stat.emoji}</p><p className="font-display text-2xl">{stat.value}</p><p className="text-xs font-bold uppercase muted">{stat.label}</p></div>
                  ))}
                </div>
                <div className="soft-card mt-4 p-4">
                  <div className="flex justify-between text-sm font-bold"><span>Level {xpLevel}</span><span>{xpProgress}/100 to next level</span></div>
                  <div className="mt-2 h-4 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-amber-400 via-pink-400 to-purple-500 transition-all" style={{ width: `${xpProgress}%` }} /></div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {(kid.xp >= 50 ? ["🌟 First steps", "🧠 Curious mind"] : ["🌟 First steps"]).map((badge) => <span key={badge} className="chip bg-amber-100 text-amber-800">{badge}</span>)}
                    {correctAttempts.length >= 5 && <span className="chip bg-emerald-100 text-emerald-700">🏅 Puzzle pro</span>}
                  </div>
                </div>
                <h3 className="font-display mt-6 text-lg">By subject</h3>
                <div className="mt-3 space-y-3">
                  {SUBJECTS.filter((item) => item.id !== "general").map((item) => {
                    const total = kidAttempts.filter((attempt) => initial.puzzles.find((puzzle) => puzzle.id === attempt.puzzleId)?.subject === item.id).length;
                    const wins = kidAttempts.filter((attempt) => attempt.correct && initial.puzzles.find((puzzle) => puzzle.id === attempt.puzzleId)?.subject === item.id).length;
                    return (
                      <div key={item.id}>
                        <div className="mb-1 flex justify-between text-xs font-bold"><span>{item.emoji} {item.label}</span><span className="muted">{wins}/{total} correct</span></div>
                        <div className="h-2.5 rounded-full bg-slate-100"><div className="h-full rounded-full bg-purple-400" style={{ width: `${total ? (wins / total) * 100 : 0}%` }} /></div>
                      </div>
                    );
                  })}
                </div>
                <h3 className="font-display mt-6 text-lg">Recent quests</h3>
                <div className="mt-3 space-y-2">
                  {kidAttempts.slice(0, 6).map((attempt) => (
                    <div key={attempt.id} className="flex items-center gap-2 rounded-xl bg-white p-3 text-xs font-bold shadow-sm">
                      <span>{attempt.correct ? "✅" : "🌱"}</span>
                      <span className="truncate">{initial.puzzles.find((puzzle) => puzzle.id === attempt.puzzleId)?.title ?? "Puzzle"}</span>
                      <span className="ml-auto muted">{clock(attempt.createdAt)}</span>
                    </div>
                  ))}
                  {kidAttempts.length === 0 && <p className="text-sm muted">No quests yet — try the puzzle tab!</p>}
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="space-y-4 xl:block">
          <div className="glass-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-widest text-purple-500">🎯 Today&apos;s mission</p>
            <div className="mt-3 flex items-center gap-3">
              <span className="grid h-14 w-14 place-items-center rounded-2xl bg-amber-100 text-2xl">🏅</span>
              <div><p className="font-display text-lg">Reach level {xpLevel + 1}</p><p className="text-xs muted">{100 - xpProgress} XP to go</p></div>
            </div>
            <div className="mt-3 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-purple-500" style={{ width: `${xpProgress}%` }} /></div>
            <button className="btn btn-sunny btn-sm mt-4 w-full" onClick={() => { setTab("puzzles"); void generatePuzzle(); }}>✨ New quest</button>
          </div>

          <div className="glass-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-widest text-purple-500">📈 Current stage</p>
            <p className="font-display mt-2 text-xl">{stageInfo?.emoji} {stageInfo?.label ?? "All stages"}</p>
            <p className="mt-1 text-sm font-bold text-purple-600">{stageInfo?.years ?? "Every year group"}</p>
            <p className="mt-2 text-xs leading-relaxed muted">{stageInfo?.description ?? "Explore puzzles and AI answers from every learning stage."}</p>
            <div className="mt-4 space-y-1.5">
              {STAGES.map((item) => (
                <button key={item.id} onClick={() => setStage(item.id)} className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs font-bold transition ${stage === item.id ? "bg-purple-100 text-purple-800" : "bg-white hover:bg-purple-50"}`}>
                  <span>{item.emoji}</span><span className="flex-1">{item.ages}</span><span className="muted">{item.years}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="glass-card p-5">
            <p className="text-xs font-extrabold uppercase tracking-widest text-purple-500">🎙️ Voice lab</p>
            <button onClick={toggleVoice} disabled={!kid.voiceInputEnabled || busy} className={`btn mt-3 w-full ${listening ? "bg-rose-500 text-white" : "btn-primary"}`}>
              {listening ? "⏹ Stop listening" : "🎤 Talk to your pal"}
            </button>
            <p className="mt-3 text-xs muted">Listening: {kid.voiceInputEnabled ? "on" : "off"} · Spoken replies: {kid.voiceOutputEnabled ? "on" : "off"} · Strict safe mode: {kid.safeMode ? "on" : "off"}</p>
            <button className="btn btn-outline btn-sm mt-3 w-full" onClick={() => { stopSpeaking(); setAvatarMode("idle"); }}>🔇 Stop voice</button>
          </div>
        </aside>
      </div>
    </main>
  );
}
