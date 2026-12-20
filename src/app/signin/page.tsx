import { redirect } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { getSessionAdult } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; demo?: string; s?: string }>;
}) {
  const { next, demo, s } = await searchParams;
  const adult = await getSessionAdult({ tokenFallback: s });
  const safeNext = next?.startsWith("/") && !next.startsWith("//") ? next : "/dashboard";
  if (adult) {
    const sep = safeNext.includes("?") ? "&" : "?";
    redirect(s ? `${safeNext}${sep}s=${encodeURIComponent(s)}` : safeNext);
  }
  return (
    <main className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-12 lg:grid-cols-2 lg:py-20">
      <div className="hidden lg:block">
        <span className="chip">🛡️ Parent-only area</span>
        <h1 className="font-display mt-5 text-5xl leading-tight">Big curiosity.<br /><span className="gradient-text">Gentle guardrails.</span></h1>
        <p className="mt-5 max-w-md text-lg muted">Create child profiles, switch learning topics and voice features on or off, choose stages and review every stored chat.</p>
        <div className="mt-8 overflow-hidden rounded-[2rem] bg-gradient-to-br from-violet-100 via-pink-100 to-amber-100 p-6">
          <img src="/characters/nova.jpg" alt="Nova the owl mascot" className="avatar-float mx-auto h-64 w-64 rounded-3xl object-cover shadow-xl" />
        </div>
        <div className="mt-6 space-y-2 text-sm font-bold text-slate-600">
          <p>✅ Password-hashed accounts &amp; httpOnly sessions</p>
          <p>✅ 10 permission switches per child</p>
          <p>✅ Everything saved to your family database</p>
        </div>
      </div>
      <div className="flex justify-center">
        <AuthForm next={safeNext} demoError={demo === "error"} />
      </div>
    </main>
  );
}
