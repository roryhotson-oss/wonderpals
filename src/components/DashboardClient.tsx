"use client";

import Link from "next/link";
import { AppLink } from "@/components/AppLink";
import { isCookieBlockedMode } from "@/components/SessionBridge";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  PERMISSIONS,
  STAGES,
  SUBJECTS,
  subjectEmoji,
  stageLabel,
  type AppState,
  type Kid,
  type PermissionKey,
} from "@/lib/constants";

function dateLabel(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return date.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
}

export function DashboardClient({ initial }: { initial: AppState }) {
  const router = useRouter();
  const [kids, setKids] = useState(initial.kids);
  const [selectedId, setSelectedId] = useState(initial.kids[0]?.id ?? "");
  const [stageFilter, setStageFilter] = useState("all");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [saving, setSaving] = useState("");
  const [notice, setNotice] = useState("");
  const [dailyDraft, setDailyDraft] = useState<number | null>(null);

  const kid = kids.find((item) => item.id === selectedId) ?? kids[0] ?? null;
  const visibleKids = kids.filter((item) => stageFilter === "all" || item.stage === stageFilter);
  const attempts = initial.attempts.filter((attempt) => !kid || attempt.kidId === kid.id);
  const messages = initial.messages.filter((message) => (!kid || message.kidId === kid.id) && (subjectFilter === "all" || message.subject === subjectFilter));
  const correct = attempts.filter((attempt) => attempt.correct).length;
  const stats = [
    { emoji: "⭐", label: "Family XP", value: kids.reduce((sum, item) => sum + item.xp, 0) },
    { emoji: "🧩", label: "Puzzles tried", value: attempts.length },
    { emoji: "🎯", label: "Correct answers", value: `${attempts.length ? Math.round((correct / attempts.length) * 100) : 0}%` },
    { emoji: "💬", label: "Stored messages", value: initial.messages.length },
  ];

  async function patchKid(values: Partial<Kid> & Record<string, unknown>) {
    if (!kid) return;
    setSaving("Saving…");
    setNotice("");
    try {
      const response = await fetch(`/api/manage/kids/${kid.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json()) as { item?: Kid; error?: string };
      if (!response.ok || !data.item) throw new Error(data.error ?? "Could not save");
      const item = data.item;
      setKids((previous) => previous.map((entry) => (entry.id === item.id ? { ...entry, ...item } : entry)));
      setNotice("Settings saved ✔");
      if (!isCookieBlockedMode()) {
        router.refresh();
      }
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save");
    } finally {
      setSaving("");
      setTimeout(() => setNotice(""), 3500);
    }
  }

  const groups = ["Access", "Voice", "Learning", "Safety"] as const;
  const selectedCharacter = initial.characters.find((character) => character.id === kid?.characterId);

  return (
    <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip">🛡️ Parent dashboard</span>
          <h1 className="font-display mt-3 text-4xl">Hello, {initial.adult.name.split(" ")[0]}!</h1>
          <p className="mt-2 muted">Everything your explorer does is stored here. Switch features on or off at any time.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href="#ai-models" className="btn btn-soft btn-sm">🤖 AI models</a>
          <Link href="/deploy" className="btn btn-outline btn-sm">📦 Push to GitHub</Link>
          <AppLink href="/play" className="btn btn-primary btn-sm">🎮 Open kid zone</AppLink>
          <AppLink href="/manage/kids" className="btn btn-outline btn-sm">⚙️ Manage items</AppLink>
        </div>
      </div>

      <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="stat-card flex items-center gap-4 p-5">
            <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white text-2xl shadow-sm">{stat.emoji}</span>
            <div><p className="font-display text-2xl">{stat.value}</p><p className="text-xs font-bold uppercase tracking-wide muted">{stat.label}</p></div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[300px_1fr]">
        <aside className="glass-card h-fit p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl">Profiles</h2>
            <AppLink href="/manage/kids/new" className="btn btn-soft btn-sm">＋ Add</AppLink>
          </div>
          <div className="mt-4 flex flex-wrap gap-1.5">
            <button className={`pill-btn ${stageFilter === "all" ? "active" : ""}`} onClick={() => setStageFilter("all")}>All stages</button>
            {STAGES.map((stage) => (
              <button key={stage.id} className={`pill-btn ${stageFilter === stage.id ? "active" : ""}`} onClick={() => setStageFilter(stage.id)}>{stage.emoji} {stage.ages}</button>
            ))}
          </div>
          <div className="mt-4 space-y-2">
            {visibleKids.length === 0 && <p className="text-sm muted">No profiles at this stage yet.</p>}
            {visibleKids.map((item) => {
              const character = initial.characters.find((entry) => entry.id === item.characterId);
              return (
                <button key={item.id} onClick={() => { setSelectedId(item.id); setDailyDraft(null); }} className={`flex w-full items-center gap-3 rounded-2xl border p-2.5 text-left transition ${kid?.id === item.id ? "border-purple-300 bg-purple-50" : "border-transparent bg-white hover:border-purple-200"}`}>
                  <img src={character?.imageUrl ?? "/characters/buster.jpg"} alt="" className="h-12 w-12 rounded-xl object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="font-display truncate">{item.name} <span className="text-xs font-semibold muted">· {item.age}</span></p>
                    <p className="truncate text-xs muted">{stageLabel(item.stage)} · {item.xp} XP</p>
                  </div>
                </button>
              );
            })}
          </div>
          {kid && (
            <div className="mt-5 rounded-2xl bg-white p-4">
              <p className="text-xs font-bold uppercase tracking-wide muted">Selected profile</p>
              <p className="font-display mt-1 text-lg">{kid.name} · {STAGES.find((stage) => stage.id === kid.stage)?.years}</p>
              <p className="mt-1 text-xs muted">{selectedCharacter ? `Pal: ${selectedCharacter.name}` : "No pal chosen"}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <AppLink href={`/manage/kids/${kid.id}/edit`} className="btn btn-outline btn-sm">Edit</AppLink>
                <AppLink href={`/manage/kids/${kid.id}/delete`} className="btn btn-danger btn-sm">Delete</AppLink>
              </div>
            </div>
          )}
        </aside>

        <div className="space-y-6">
          <section className="glass-card p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl">Permission switches</h2>
                <p className="mt-1 text-sm muted">{kid ? `Controls for ${kid.name}` : "Add a child profile to begin"}</p>
              </div>
              <div className="flex items-center gap-2 text-xs font-bold">
                <span className="chip">{saving || "Up to date"}</span>
                {notice && <span className="chip bg-emerald-100 text-emerald-700">{notice}</span>}
              </div>
            </div>
            {kid ? (
              <>
                <div className="mt-6 grid gap-5 md:grid-cols-2">
                  {groups.map((group) => (
                    <div key={group}>
                      <p className="mb-2 text-xs font-extrabold uppercase tracking-widest text-purple-500">{group}</p>
                      <div className="space-y-2">
                        {PERMISSIONS.filter((permission) => permission.group === group).map((permission) => {
                          const on = Boolean(kid[permission.key as PermissionKey]);
                          return (
                            <button key={permission.key} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-sm transition hover:shadow-md" onClick={() => patchKid({ [permission.key]: !on })}>
                              <span className="text-xl">{permission.emoji}</span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-sm font-extrabold">{permission.label}</span>
                                <span className="block truncate text-xs muted">{permission.description}</span>
                              </span>
                              <span className={`toggle-track ${on ? "on" : ""}`}><span className="toggle-knob block" /></span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
                <div className="divider my-6" />
                <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                  <div>
                    <label className="label" htmlFor="stage">Learning stage / year group</label>
                    <select id="stage" className="select" value={kid.stage} onChange={(e) => patchKid({ stage: e.target.value })}>
                      {STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.emoji} {stage.label} · {stage.years}</option>)}
                    </select>
                  </div>
                  <div className="flex items-end gap-2">
                    <div className="w-28">
                      <label className="label" htmlFor="minutes">Daily minutes</label>
                      <input id="minutes" type="number" min={5} max={180} className="input" value={dailyDraft ?? kid.dailyMinutes} onChange={(e) => setDailyDraft(Number(e.target.value))} />
                    </div>
                    <button className="btn btn-soft" onClick={() => { if (dailyDraft !== null) patchKid({ dailyMinutes: dailyDraft }); }}>Save</button>
                  </div>
                </div>
                <p className="mt-3 text-xs muted">Daily minutes set a gentle conversation budget; puzzles, subjects and voice features can be switched independently.</p>
              </>
            ) : (
              <div className="mt-6 rounded-2xl bg-white p-8 text-center">
                <p className="text-3xl">🧒</p>
                <p className="mt-2 font-bold">No child profiles yet</p>
                <AppLink href="/manage/kids/new" className="btn btn-primary btn-sm mt-4">Create first profile</AppLink>
              </div>
            )}
          </section>

          <section className="glass-card p-5 sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><h2 className="font-display text-2xl">Stored conversations</h2><p className="mt-1 text-sm muted">Full transparency, newest first.</p></div>
              <div className="flex flex-wrap gap-1.5">
                <button className={`pill-btn ${subjectFilter === "all" ? "active" : ""}`} onClick={() => setSubjectFilter("all")}>All</button>
                {SUBJECTS.map((subject) => (
                  <button key={subject.id} className={`pill-btn ${subjectFilter === subject.id ? "active" : ""}`} onClick={() => setSubjectFilter(subject.id)}>{subject.emoji}</button>
                ))}
              </div>
            </div>
            <div className="scroll-area mt-5 max-h-96 space-y-2 overflow-y-auto pr-2">
              {messages.length === 0 && <p className="rounded-2xl bg-white p-6 text-center text-sm muted">No messages here yet. Start a chat in the kid zone!</p>}
              {messages.slice(0, 50).map((message) => (
                <div key={message.id} className="rounded-2xl bg-white p-3.5 shadow-sm">
                  <div className="mb-1 flex flex-wrap items-center gap-2 text-xs font-bold">
                    <span className={`chip ${message.role === "assistant" ? "bg-purple-100 text-purple-700" : "bg-amber-100 text-amber-700"}`}>{message.role === "assistant" ? "🦊 AI pal" : "🧒 Child"}</span>
                    <span className="chip">{subjectEmoji(message.subject)} {message.subject}</span>
                    {message.source === "voice" && <span className="chip">🎤 voice</span>}
                    <span className="ml-auto muted">{dateLabel(message.createdAt)}</span>
                  </div>
                  <p className="text-sm leading-relaxed text-slate-700">{message.content}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="glass-card p-5 sm:p-7">
            <h2 className="font-display text-2xl">Create, edit &amp; delete</h2>
            <p className="mt-1 text-sm muted">Use dedicated pages for each item type.</p>
            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                { href: "/manage/kids", emoji: "🧒", title: "Child profiles", body: "Ages, stages and pal choices" },
                { href: "/manage/puzzles", emoji: "🧩", title: "Puzzle library", body: "Custom questions and answers" },
                { href: "/manage/characters", emoji: "🎭", title: "Characters", body: "Add your own learning pals" },
              ].map((item) => (
                <AppLink key={item.href} href={item.href} className="soft-card p-4 transition hover:-translate-y-1 hover:shadow-lg">
                  <span className="text-2xl">{item.emoji}</span>
                  <p className="font-display mt-2 text-lg">{item.title}</p>
                  <p className="text-xs muted">{item.body}</p>
                </AppLink>
              ))}
            </div>
          </section>
        </div>
      </div>
    </main>
  );
}
