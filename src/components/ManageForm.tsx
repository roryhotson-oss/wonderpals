"use client";

import { AppLink } from "@/components/AppLink";
import { isCookieBlockedMode, withFallbackParam } from "@/components/SessionBridge";
import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import {
  DIFFICULTIES,
  PERMISSIONS,
  STAGES,
  SUBJECTS,
  type Character,
  type EntityKind,
  type Kid,
  type Puzzle,
  type SubjectId,
} from "@/lib/constants";
import { ENTITY_LABELS } from "@/lib/manage";

const CHARACTER_IMAGES = [
  "/characters/buster.jpg",
  "/characters/nova.jpg",
  "/characters/pip.jpg",
  "/characters/ember.jpg",
];

type Item = Kid | Puzzle | Character;

function defaults(entity: EntityKind): Record<string, unknown> {
  if (entity === "kids") {
    const values: Record<string, unknown> = {
      name: "", age: 7, stage: "early", characterId: "", dailyMinutes: 30,
    };
    for (const permission of PERMISSIONS) values[permission.key] = true;
    return values;
  }
  if (entity === "puzzles") {
    return {
      title: "", subject: "maths", stage: "early", difficulty: "starter",
      prompt: "", choices: "Option one\nOption two\nOption three", correctAnswer: "",
      explanation: "", isActive: true,
    };
  }
  return {
    name: "", tagline: "A curious learning buddy", imageUrl: CHARACTER_IMAGES[0], color: "#fcd34d",
    accent: "#f59e0b", voicePitch: 1, isActive: true,
  };
}

export function ManageForm({ entity, item, characters }: { entity: EntityKind; item?: Item | null; characters: Character[] }) {
  const router = useRouter();
  const initial = item
    ? {
        ...defaults(entity),
        ...Object.fromEntries(Object.entries(item).filter(([key]) => key !== "createdAt")),
        ...(entity === "puzzles" ? { choices: (item as Puzzle).choices.join("\n") } : {}),
      }
    : defaults(entity);
  const [form, setForm] = useState<Record<string, unknown>>(initial);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const label = ENTITY_LABELS[entity];
  const isEdit = Boolean(item);

  const set = (key: string, value: unknown) => setForm((previous) => ({ ...previous, [key]: value }));
  const value = (key: string) => (form[key] ?? "") as string | number | boolean;

  async function submit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const response = await fetch(item ? `/api/manage/${entity}/${item.id}` : `/api/manage/${entity}`, {
        method: item ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error ?? "Could not save");
      const target = withFallbackParam(`/manage/${entity}`);
      if (isCookieBlockedMode()) {
        window.location.assign(target);
      } else {
        router.push(target);
        router.refresh();
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Could not save");
      setLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <AppLink href={`/manage/${entity}`} className="text-sm font-bold text-purple-600">← Back to {label.plural.toLowerCase()}</AppLink>
      <div className="glass-card mt-5 p-6 sm:p-8">
        <span className="chip">{label.emoji} {isEdit ? "Edit item" : "Create item"}</span>
        <h1 className="font-display mt-3 text-3xl">{isEdit ? `Edit ${label.singular.toLowerCase()}` : `New ${label.singular.toLowerCase()}`}</h1>
        <p className="mt-2 text-sm muted">{label.description}. Changes are saved to your family database.</p>
        <form onSubmit={submit} className="mt-7 space-y-5">
          {entity === "kids" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="name">Child&apos;s first name</label><input id="name" className="input" required value={String(value("name"))} onChange={(e) => set("name", e.target.value)} placeholder="Mia" /></div>
                <div><label className="label" htmlFor="age">Age (5–15)</label><input id="age" type="number" min={5} max={15} className="input" value={Number(value("age"))} onChange={(e) => set("age", Number(e.target.value))} /></div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label" htmlFor="stage">Learning stage</label>
                  <select id="stage" className="select" value={String(value("stage"))} onChange={(e) => set("stage", e.target.value)}>
                    {STAGES.map((stage) => <option key={stage.id} value={stage.id}>{stage.emoji} {stage.label} · {stage.years}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label" htmlFor="characterId">Starting character</label>
                  <select id="characterId" className="select" value={String(value("characterId") ?? "")} onChange={(e) => set("characterId", e.target.value)}>
                    <option value="">Choose later</option>
                    {characters.filter((character) => character.isActive).map((character) => <option key={character.id} value={character.id}>{character.name}</option>)}
                  </select>
                </div>
              </div>
              <div><label className="label" htmlFor="dailyMinutes">Daily conversation minutes</label><input id="dailyMinutes" type="number" min={5} max={180} className="input" value={Number(value("dailyMinutes"))} onChange={(e) => set("dailyMinutes", Number(e.target.value))} /></div>
              <div className="rounded-2xl bg-violet-50 p-4">
                <p className="mb-3 text-sm font-extrabold text-purple-700">🛡️ Starting permissions</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {PERMISSIONS.map((permission) => {
                    const on = Boolean(form[permission.key]);
                    return (
                      <button type="button" key={permission.key} onClick={() => set(permission.key, !on)} className="flex items-center gap-2 rounded-xl bg-white p-2.5 text-left">
                        <span>{permission.emoji}</span><span className="flex-1 text-xs font-bold">{permission.label}</span>
                        <span className={`toggle-track scale-75 ${on ? "on" : ""}`}><span className="toggle-knob block" /></span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {entity === "puzzles" && (
            <>
              <div><label className="label" htmlFor="title">Title</label><input id="title" className="input" required value={String(value("title"))} onChange={(e) => set("title", e.target.value)} placeholder="Fraction treasure hunt" /></div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div><label className="label" htmlFor="subject">Subject</label><select id="subject" className="select" value={String(value("subject"))} onChange={(e) => set("subject", e.target.value)}>{SUBJECTS.filter((s) => s.id !== "general").map((s) => <option key={s.id} value={s.id}>{s.emoji} {s.label}</option>)}</select></div>
                <div><label className="label" htmlFor="stage">Stage</label><select id="stage" className="select" value={String(value("stage"))} onChange={(e) => set("stage", e.target.value)}>{STAGES.map((s) => <option key={s.id} value={s.id}>{s.ages}</option>)}</select></div>
                <div><label className="label" htmlFor="difficulty">Difficulty</label><select id="difficulty" className="select" value={String(value("difficulty"))} onChange={(e) => set("difficulty", e.target.value)}>{DIFFICULTIES.map((d) => <option key={d.id} value={d.id}>{d.emoji} {d.label}</option>)}</select></div>
              </div>
              <div><label className="label" htmlFor="prompt">Question</label><textarea id="prompt" className="textarea" required value={String(value("prompt"))} onChange={(e) => set("prompt", e.target.value)} placeholder="What is half of 12?" /></div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="choices">Answer choices (one per line)</label><textarea id="choices" className="textarea" value={String(value("choices"))} onChange={(e) => set("choices", e.target.value)} /></div>
                <div className="space-y-4">
                  <div><label className="label" htmlFor="correctAnswer">Correct answer</label><input id="correctAnswer" className="input" required value={String(value("correctAnswer"))} onChange={(e) => set("correctAnswer", e.target.value)} placeholder="Must match one choice" /></div>
                  <div><label className="label" htmlFor="explanation">Explanation</label><input id="explanation" className="input" value={String(value("explanation"))} onChange={(e) => set("explanation", e.target.value)} placeholder="Why is it correct?" /></div>
                </div>
              </div>
              <Toggle label="Active in the kid zone" checked={Boolean(form.isActive)} onChange={(checked) => set("isActive", checked)} />
            </>
          )}

          {entity === "characters" && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="label" htmlFor="name">Character name</label><input id="name" className="input" required value={String(value("name"))} onChange={(e) => set("name", e.target.value)} placeholder="Comet" /></div>
                <div><label className="label" htmlFor="tagline">Tagline</label><input id="tagline" className="input" value={String(value("tagline"))} onChange={(e) => set("tagline", e.target.value)} /></div>
              </div>
              <div>
                <label className="label" htmlFor="imageUrl">Avatar image</label>
                <select id="imageUrl" className="select" value={String(value("imageUrl"))} onChange={(e) => set("imageUrl", e.target.value)}>
                  {CHARACTER_IMAGES.map((image) => <option key={image} value={image}>{image.split("/").pop()}</option>)}
                  {!CHARACTER_IMAGES.includes(String(value("imageUrl"))) && <option value={String(value("imageUrl"))}>Custom: {String(value("imageUrl"))}</option>}
                </select>
                <div className="mt-3 flex items-center gap-3 rounded-2xl bg-violet-50 p-3">
                  <img src={String(value("imageUrl"))} alt="Avatar preview" className="h-20 w-20 rounded-2xl object-cover" />
                  <p className="text-xs muted">Choose one of the illustrated WonderPals. Custom image URLs can also be saved from the database.</p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-3">
                <div><label className="label" htmlFor="color">Main colour</label><input id="color" type="color" className="input h-12 p-1" value={String(value("color"))} onChange={(e) => set("color", e.target.value)} /></div>
                <div><label className="label" htmlFor="accent">Accent colour</label><input id="accent" type="color" className="input h-12 p-1" value={String(value("accent"))} onChange={(e) => set("accent", e.target.value)} /></div>
                <div><label className="label" htmlFor="voicePitch">Voice pitch</label><select id="voicePitch" className="select" value={Number(value("voicePitch"))} onChange={(e) => set("voicePitch", Number(e.target.value))}><option value={0}>Deeper</option><option value={1}>Friendly</option><option value={2}>Cheerful</option><option value={3}>Squeaky</option></select></div>
              </div>
              <Toggle label="Available to choose" checked={Boolean(form.isActive)} onChange={(checked) => set("isActive", checked)} />
            </>
          )}

          {error && <p className="rounded-xl bg-red-50 px-4 py-3 text-sm font-bold text-red-600">{error}</p>}
          <div className="flex flex-wrap gap-3 pt-2">
            <button className="btn btn-primary" disabled={loading}>{loading ? "Saving…" : isEdit ? "💾 Save changes" : "✨ Create item"}</button>
            <AppLink href={`/manage/${entity}`} className="btn btn-outline">Cancel</AppLink>
          </div>
        </form>
      </div>
    </main>
  );
}

function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button type="button" className="flex w-full items-center gap-3 rounded-2xl bg-violet-50 p-3 text-left" onClick={() => onChange(!checked)}>
      <span className="flex-1 text-sm font-extrabold">{label}</span>
      <span className={`toggle-track ${checked ? "on" : ""}`}><span className="toggle-knob block" /></span>
    </button>
  );
}

export function subjectSelectOptions(): SubjectId[] {
  return SUBJECTS.map((subject) => subject.id);
}
