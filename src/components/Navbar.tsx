"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Cloud, GitCompareArrows, FolderKanban, Scale, Code2, Sparkles } from "lucide-react";
import { cn } from "@/lib/validation";

const NAV_ITEMS = [
  { href: "/", label: "Advisor", icon: Sparkles },
  { href: "/scenarios", label: "Scenarios", icon: FolderKanban },
  { href: "/compare", label: "Compare", icon: GitCompareArrows },
  { href: "/how-we-decide", label: "How We Decide", icon: Scale },
  { href: "/api-docs", label: "API Docs", icon: Code2 },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-200/70 bg-white/75 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-violet-600 via-fuchsia-500 to-orange-400 flex items-center justify-center text-white shadow-md shadow-fuchsia-200/70 group-hover:scale-105 group-hover:rotate-3 transition-all">
            <Cloud className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <div className="font-bold text-zinc-900 text-base tracking-tight flex items-center gap-1.5">
              CloudWise
              <span className="text-[10px] font-bold uppercase tracking-wider bg-gradient-to-r from-violet-100 to-amber-100 text-violet-800 px-1.5 py-0.5 rounded-md border border-violet-200/70">
                ABES Cloud
              </span>
            </div>
            <p className="text-[11px] text-zinc-500 hidden sm:block">
              Service-Model &amp; Cost Advisor
            </p>
          </div>
        </Link>

        <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/" ? pathname === "/" : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all duration-150",
                  active
                    ? "bg-gradient-to-r from-violet-600 to-fuchsia-500 text-white shadow-sm shadow-violet-300/70"
                    : "text-zinc-600 hover:bg-zinc-100/90 hover:text-zinc-900"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="hidden md:inline">{label}</span>
                <span className="md:hidden text-xs">{label.split(" ")[0]}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
