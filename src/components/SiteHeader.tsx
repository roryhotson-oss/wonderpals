import Link from "next/link";
import { getSessionAdult } from "@/lib/auth";
import { SiteHeaderNav } from "@/components/SiteHeaderNav";

export async function SiteHeader() {
  const adult = await getSessionAdult();
  return (
    <header className="sticky top-0 z-40 border-b border-white/70 bg-white/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5 font-display text-lg">
          <span className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-amber-300 to-orange-400 text-xl shadow-md">🦊</span>
          <span className="hidden sm:inline">Wonder<span className="text-purple-600">Pals</span></span>
        </Link>
        <SiteHeaderNav initialAdult={adult} />
      </div>
    </header>
  );
}
