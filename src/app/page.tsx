import Link from "next/link";
import { DemoButton } from "@/components/DemoButton";
import { ensureSeed } from "@/lib/seed";
import { DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/demo";
import { STAGES, SUBJECTS } from "@/lib/constants";

export const dynamic = "force-dynamic";

const characters = [
  { name: "Buster", image: "/characters/buster.jpg", color: "#fef3c7", tag: "Brave sums explorer" },
  { name: "Nova", image: "/characters/nova.jpg", color: "#ede9fe", tag: "Big-question owl" },
  { name: "Pip", image: "/characters/pip.jpg", color: "#d1fae5", tag: "Puzzle robot" },
  { name: "Ember", image: "/characters/ember.jpg", color: "#ffe4e6", tag: "Story dragon" },
];

export default async function HomePage() {
  await ensureSeed();
  return (
    <main>
      <section className="hero-bg">
        <div className="mx-auto grid max-w-7xl items-center gap-10 px-6 py-16 lg:grid-cols-[1.05fr_.95fr] lg:py-24">
          <div className="fade-in">
            <span className="chip bg-white/90 text-purple-700 shadow-sm">🌈 Voice-first AI · Ages 5–15 · Parent-controlled</span>
            <h1 className="font-display mt-6 text-5xl leading-[1.04] sm:text-6xl lg:text-7xl">
              Meet your child&apos;s <span className="gradient-text">curious AI pal.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-slate-700">
              Talk out loud, choose a lovable character, solve maths and English puzzles, and explore big questions — all tuned to your child&apos;s age and protected by grown-up switches.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <DemoButton next="/play" className="btn btn-primary text-base">🚀 Start the Kid Demo</DemoButton>
              <DemoButton next="/dashboard" className="btn btn-sunny text-base">🛡️ Try Parent Dashboard</DemoButton>
              <Link href="/#features" className="btn btn-outline text-base">See how it works</Link>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-3 text-sm text-slate-600">
              <span className="font-bold">Demo login:</span>
              <code className="rounded-lg bg-white/90 px-3 py-1.5 font-mono text-xs text-purple-700 shadow-sm">{DEMO_EMAIL}</code>
              <code className="rounded-lg bg-white/90 px-3 py-1.5 font-mono text-xs text-purple-700 shadow-sm">{DEMO_PASSWORD}</code>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="glass-card overflow-hidden p-5">
              <div className="relative grid place-items-center rounded-3xl bg-gradient-to-br from-amber-100 via-pink-100 to-violet-200 py-6">
                <div className="absolute inset-8 rounded-full bg-white/30 blur-2xl" />
                <img src="/characters/buster.jpg" alt="Buster the friendly learning mascot" className="avatar-float relative z-10 h-64 w-64 rounded-3xl object-cover sm:h-72 sm:w-72" />
                <div className="speech-bubble absolute -bottom-2 left-1/2 z-20 w-[85%] -translate-x-1/2 px-4 py-3 text-center text-sm font-bold text-purple-800">
                  &ldquo;Hi! What shall we wonder about today?&rdquo;
                </div>
              </div>
              <div className="mt-8 flex items-center justify-between gap-3">
                <div>
                  <p className="font-display text-xl">Buster is listening</p>
                  <p className="text-sm muted">Talk, type, learn, repeat ✨</p>
                </div>
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-purple-600 text-2xl text-white shadow-lg shadow-purple-300">🎤</span>
              </div>
            </div>
            <div className="soft-card absolute -left-5 top-10 hidden rotate-[-8deg] px-4 py-2 text-sm font-bold shadow-lg sm:block">🔢 8 + 5 = 13!</div>
            <div className="soft-card absolute -right-5 bottom-20 hidden rotate-[6deg] px-4 py-2 text-sm font-bold shadow-lg sm:block">📚 Story time</div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-7xl px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <span className="chip">✨ Built for growing minds</span>
          <h2 className="font-display mt-4 text-4xl">A whole world of safe discovery</h2>
          <p className="mt-3 muted">One playful place for voice chat, curriculum-friendly puzzles and full parent transparency.</p>
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            { emoji: "🎤", title: "Talk & listen", text: "Ask with your voice, hear the character answer, or type instead." },
            { emoji: "🎭", title: "Choose a pal", text: "Four illustrated characters with their own voice and personality." },
            { emoji: "🧩", title: "Puzzles & XP", text: "Maths, English, science and logic quests with instant explanations." },
            { emoji: "🛡️", title: "Parent controls", text: "Ten permission switches, stage filters, time limits and chat transcripts." },
          ].map((feature) => (
            <div key={feature.title} className="glass-card p-6 transition hover:-translate-y-1">
              <div className="text-3xl">{feature.emoji}</div>
              <h3 className="font-display mt-4 text-xl">{feature.title}</h3>
              <p className="mt-2 text-sm leading-relaxed muted">{feature.text}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-10">
        <div className="glass-card overflow-hidden p-6 sm:p-9">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <span className="chip">🎭 Character chooser</span>
              <h2 className="font-display mt-3 text-3xl">Pick a learning buddy</h2>
            </div>
            <p className="text-sm muted">Every character adapts to the same age-safe AI and parent rules.</p>
          </div>
          <div className="mt-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {characters.map((character) => (
              <div key={character.name} className="soft-card overflow-hidden transition hover:-translate-y-1 hover:shadow-lg">
                <div className="grid place-items-center" style={{ background: character.color }}>
                  <img src={character.image} alt={character.name} className="h-40 w-full object-cover" />
                </div>
                <div className="p-4">
                  <p className="font-display text-lg">{character.name}</p>
                  <p className="text-xs muted">{character.tag}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 py-16">
        <div className="text-center">
          <span className="chip">📈 Stages of years</span>
          <h2 className="font-display mt-4 text-4xl">Grows from age 5 to 15</h2>
          <p className="mt-3 muted">Words, examples and puzzles change with each learning stage.</p>
        </div>
        <div className="mt-9 grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {STAGES.map((stage) => (
            <div key={stage.id} className="stat-card p-5">
              <div className="flex items-center justify-between">
                <span className="text-3xl">{stage.emoji}</span>
                <span className="chip" style={{ background: `${stage.color}66` }}>{stage.ages}</span>
              </div>
              <h3 className="font-display mt-4 text-xl">{stage.label}</h3>
              <p className="text-sm font-bold text-purple-600">{stage.years}</p>
              <p className="mt-2 text-sm muted">{stage.description}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap justify-center gap-2">
          {SUBJECTS.map((subject) => (
            <span key={subject.id} className="chip px-4 py-2 text-sm" style={{ background: subject.color }}>{subject.emoji} {subject.label}</span>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-6 pb-8">
        <div className="relative overflow-hidden rounded-[2.5rem] bg-gradient-to-br from-violet-600 via-purple-600 to-fuchsia-500 px-8 py-14 text-center text-white shadow-2xl shadow-purple-200">
          <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
          <div className="absolute -bottom-16 -right-8 h-56 w-56 rounded-full bg-white/10" />
          <h2 className="font-display relative text-4xl sm:text-5xl">Ready for a big question?</h2>
          <p className="relative mx-auto mt-4 max-w-xl text-purple-100">Sign in as a grown-up, set the switches, then hand the screen to your explorer.</p>
          <div className="relative mt-7 flex flex-wrap justify-center gap-3">
            <DemoButton next="/play" className="btn btn-sunny text-base">✨ Try WonderPals now</DemoButton>
            <DemoButton next="/dashboard" className="btn btn-soft text-base">🛡️ Open Parent Demo</DemoButton>
          </div>
        </div>
      </section>
    </main>
  );
}
