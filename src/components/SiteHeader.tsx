import Link from "next/link";
import { getSessionAdult } from "@/lib/auth";
import { SignOutButton } from "@/components/SignOutButton";

export async function SiteHeader() {
  const adult = await getSessionAdult();
  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-400 text-xl shadow-md">🦊</span>
          <span className="hidden sm:inline">Wonder<span className="text-purple-600">Pals</span></span>
        </Link>
        <nav className="ml-auto flex items-center gap-1.5 text-sm font-bold sm:gap-2">
          {adult ? (
            <>
              <Link className="btn btn-soft btn-sm hidden sm:inline-flex" href="/play">🎮 Kid zone</Link>
              <Link className="btn btn-outline btn-sm" href="/dashboard">🛡️ Parent</Link>
              <Link className="btn btn-outline btn-sm hidden md:inline-flex" href="/manage/kids">⚙️ Manage</Link>
              <span className="hidden text-xs font-semibold text-slate-500 lg:inline">{adult.name}</span>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link className="btn btn-outline btn-sm" href="/#features">Explore</Link>
              <Link className="btn btn-primary btn-sm" href="/signin">Parent sign in</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
