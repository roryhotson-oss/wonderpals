"use client";

import { AppLink } from "@/components/AppLink";
import { useState } from "react";
import {
  STAGES,
  SUBJECTS,
  subjectEmoji,
  stageLabel,
  type Character,
  type EntityKind,
  type Kid,
  type Puzzle,
} from "@/lib/constants";
import { ENTITY_LABELS } from "@/lib/manage";

type Item = Kid | Puzzle | Character;

export function ManageList({ entity, items, adultId }: { entity: EntityKind; items: Item[]; adultId: string }) {
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("all");
  const [stage, setStage] = useState("all");
  const [ownership, setOwnership] = useState<"all" | "mine" | "library">("all");
  const label = ENTITY_LABELS[entity];

  const filtered = items.filter((item) => {
    const owned = item.adultId === adultId;
    if (ownership === "mine" && !owned) return false;
    if (ownership === "library" && owned) return false;
    const haystack = `${"name" in item ? item.name : ""} ${"title" in item ? item.title : ""} ${"prompt" in item ? item.prompt : ""} ${"tagline" in item ? item.tagline : ""}`.toLowerCase();
    if (search && !haystack.includes(search.toLowerCase())) return false;
    if (entity === "puzzles") {
      const puzzle = item as Puzzle;
      if (subject !== "all" && puzzle.subject !== subject) return false;
      if (stage !== "all" && puzzle.stage !== stage) return false;
    }
    if (entity === "kids" && stage !== "all" && (item as Kid).stage !== stage) return false;
    return true;
  });

  return (
    <main className="mx-auto max-w-7xl px-4 py-9 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="chip">⚙️ Family management</span>
          <h1 className="font-display mt-3 text-4xl">{label.plural}</h1>
          <p className="mt-2 muted">{label.description}</p>
        </div>
        <div className="flex gap-2">
          <AppLink href="/dashboard" className="btn btn-outline btn-sm">← Dashboard</AppLink>
          <AppLink href={`/manage/${entity}/new`} className="btn btn-primary btn-sm">＋ Create new</AppLink>
        </div>
      </div>

      <div className="mt-6 flex flex-wrap gap-1.5">
        {(["kids", "puzzles", "characters"] as const).map((kind) => (
          <AppLink key={kind} href={`/manage/${kind}`} className={`pill-btn ${kind === entity ? "active" : ""}`}>{ENTITY_LABELS[kind].emoji} {ENTITY_LABELS[kind].plural}</AppLink>
        ))}
      </div>

      <div className="glass-card mt-5 p-4">
        <div className="grid gap-3 md:grid-cols-[1fr_auto_auto_auto]">
          <input className="input" placeholder="🔍 Search items…" value={search} onChange={(e) => setSearch(e.target.value)} />
          {entity === "puzzles" && (
            <select className="select md:w-40" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="all">All subjects</option>
              {SUBJECTS.filter((item) => item.id !== "general").map((item) => <option key={item.id} value={item.id}>{item.emoji} {item.label}</option>)}
            </select>
          )}
          {entity !== "characters" && (
            <select className="select md:w-44" value={stage} onChange={(e) => setStage(e.target.value)}>
              <option value="all">All stages</option>
              {STAGES.map((item) => <option key={item.id} value={item.id}>{item.emoji} {item.ages}</option>)}
            </select>
          )}
          <select className="select md:w-36" value={ownership} onChange={(e) => setOwnership(e.target.value as typeof ownership)}>
            <option value="all">Everything</option>
            <option value="mine">My items</option>
            <option value="library">Library</option>
          </select>
        </div>
        <p className="mt-3 text-xs font-bold muted">Showing {filtered.length} of {items.length} items</p>
      </div>

      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {filtered.map((item) => {
          const owned = item.adultId === adultId;
          const name = "name" in item ? item.name : "title" in item ? item.title : "Untitled";
          const detail = "prompt" in item ? item.prompt : "tagline" in item ? item.tagline : `${(item as Kid).age} years old · ${stageLabel((item as Kid).stage)}`;
          const image = "imageUrl" in item ? item.imageUrl : null;
          return (
            <div key={item.id} className="soft-card overflow-hidden">
              <div className="flex gap-3 p-4">
                {image && <img src={image} alt="" className="h-16 w-16 shrink-0 rounded-2xl object-cover" />}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h2 className="font-display truncate text-lg">{name}</h2>
                    <span className={`chip ${owned ? "bg-emerald-100 text-emerald-700" : ""}`}>{owned ? "My item" : "Library"}</span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs muted">{detail}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {"subject" in item && <span className="chip">{subjectEmoji(item.subject)} {item.subject}</span>}
                    {"stage" in item && <span className="chip">{STAGES.find((s) => s.id === item.stage)?.emoji} {STAGES.find((s) => s.id === item.stage)?.ages}</span>}
                    {"difficulty" in item && <span className="chip">🎯 {item.difficulty}</span>}
                    {"xp" in item && <span className="chip">⭐ {item.xp} XP</span>}
                    {"isActive" in item && <span className={`chip ${item.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100"}`}>{item.isActive ? "Active" : "Hidden"}</span>}
                  </div>
                </div>
              </div>
              <div className="flex gap-2 border-t border-slate-100 bg-slate-50/70 px-4 py-3">
                {owned ? (
                  <>
                    <AppLink href={`/manage/${entity}/${item.id}/edit`} className="btn btn-soft btn-sm">✏️ Edit</AppLink>
                    <AppLink href={`/manage/${entity}/${item.id}/delete`} className="btn btn-danger btn-sm">🗑️ Delete</AppLink>
                  </>
                ) : (
                  <span className="text-xs font-bold muted">🔒 Built-in library item — make your own to edit it</span>
                )}
                {"choices" in item && <span className="ml-auto self-center text-xs font-bold muted">{item.choices.length} choices</span>}
              </div>
            </div>
          );
        })}
      </div>
      {filtered.length === 0 && <div className="glass-card mt-5 p-10 text-center muted">No items match these filters. Try clearing the search or create something new.</div>}
    </main>
  );
}
